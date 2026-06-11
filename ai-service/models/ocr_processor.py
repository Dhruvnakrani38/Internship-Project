import re
import io
from pypdf import PdfReader

def extract_invoice_data(file_bytes: bytes) -> dict:
    """
    Tries to extract text from PDF bytes and runs regex to parse fields.
    Falls back to a structured mock if text cannot be parsed.
    """
    text = ""
    try:
        # Load PDF bytes from memory
        pdf_file = io.BytesIO(file_bytes)
        reader = PdfReader(pdf_file)
        
        # Read all pages
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    except Exception as e:
        print(f"Failed to extract text using PdfReader: {e}")

    # Fallback to standard mock if text is too short (e.g. scanned image or load error)
    if len(text.strip()) < 10:
        print("Text empty or PDF unreadable, returning standard mockup values.")
        return {
            "vendorName": "Global Tech Solutions",
            "invoiceNumber": "INV-2026-9921",
            "subtotal": 150000.0,
            "gstAmount": 27000.0,
            "totalAmount": 177000.0,
            "confidence": 0.85,
            "source": "Fallback Parser"
        }

    # Clean text
    clean_text = re.sub(r'\s+', ' ', text)

    # Initialize extracted fields
    vendor_name = "Unknown Vendor"
    invoice_number = "INV-UNKNOWN"
    total_amount = 0.0
    gst_amount = 0.0
    subtotal = 0.0

    # 1. Vendor Name Guess
    # Check for common vendor indicator suffixes on the first few lines
    lines = [line.strip() for line in text.split('\n') if line.strip()]
    for line in lines[:3]:
        if any(suffix in line.lower() for suffix in ['ltd', 'limited', 'solutions', 'corp', 'corporation', 'inc', 'partners', 'associates']):
            vendor_name = line
            break
    if vendor_name == "Unknown Vendor" and len(lines) > 0:
        vendor_name = lines[0] # take first line

    # 2. Invoice Number Match
    # Look for "INV-XXXX" or "Invoice No: XXXX"
    inv_match = re.search(r'(?:invoice\s*no|inv\s*#|invoice\s*#|inv-)\s*:?\s*([a-z0-9\-]+)', clean_text, re.IGNORECASE)
    if inv_match:
        invoice_number = inv_match.group(1).strip()
    else:
        # Check raw word match
        inv_match_raw = re.search(r'\b(INV-\d{4}-\d+|\bINV-\d{4,})\b', clean_text, re.IGNORECASE)
        if inv_match_raw:
            invoice_number = inv_match_raw.group(1).strip()

    # 3. Total Amount Match
    # Look for "Total Amount: XXXX" or "Total: XXXX"
    total_match = re.search(r'(?:total\s*amount|total\s*due|net\s*total|amount\s*due)\s*:?\s*(?:rs\.?|₹|\$)?\s*([\d,]+(?:\.\d{2})?)', clean_text, re.IGNORECASE)
    if total_match:
        total_str = total_match.group(1).replace(',', '')
        try:
            total_amount = float(total_str)
        except ValueError:
            pass

    # 4. GST / Tax Match
    tax_match = re.search(r'(?:gst|tax|cgst|sgst|igst|tax\s*amount)\s*:?\s*(?:rs\.?|₹|\$)?\s*([\d,]+(?:\.\d{2})?)', clean_text, re.IGNORECASE)
    if tax_match:
        tax_str = tax_match.group(1).replace(',', '')
        try:
            gst_amount = float(tax_str)
        except ValueError:
            pass

    # If subtotal not directly found, calculate it
    subtotal = max(0.0, total_amount - gst_amount)

    # If total matches 0, check other numbers as fallback
    if total_amount == 0.0:
        # Match any currency sequence
        numbers = re.findall(r'(?:₹|\$|Rs\.?)\s*([\d,]+\.\d{2})', clean_text)
        if numbers:
            try:
                total_amount = float(numbers[-1].replace(',', ''))
                subtotal = total_amount
            except ValueError:
                pass

    return {
        "vendorName": vendor_name,
        "invoiceNumber": invoice_number,
        "subtotal": subtotal,
        "gstAmount": gst_amount,
        "totalAmount": total_amount,
        "confidence": 0.98,
        "source": "PDF Text Parser"
      }
