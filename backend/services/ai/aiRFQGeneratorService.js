import axios from 'axios';

// Fallback rules-based generator if Gemini API key is missing or fails
const generateFallbackRFQ = (promptText) => {
  const text = promptText.toLowerCase();
  
  let title = 'General Procurement RFQ';
  let description = `Request for items based on requirements: ${promptText}`;
  let category = 'Office Supplies';
  let items = [{ itemDescription: 'Standard Procurement Item', quantity: 10, unit: 'units' }];
  let deadlineDays = 14;

  if (text.includes('laptop') || text.includes('dell') || text.includes('macbook') || text.includes('computer')) {
    title = 'Procurement of High-Performance Laptops';
    category = 'IT Equipment';
    let qty = 10;
    const qtyMatch = text.match(/\b\d+\b/);
    if (qtyMatch) qty = parseInt(qtyMatch[0]);

    items = [
      { itemDescription: 'Developer Specification Laptops (Core i7/32GB RAM/1TB SSD)', quantity: qty, unit: 'units' },
      { itemDescription: 'Compatible USB-C Multi-port Docks', quantity: qty, unit: 'units' }
    ];
    description = `RFQ for developer-ready laptops to support standard tech onboarding. Must include standard manufacturer warranty.`;
  } else if (text.includes('chair') || text.includes('desk') || text.includes('table') || text.includes('furniture')) {
    title = 'Office Ergonomic Furniture Supply';
    category = 'Furniture';
    let qty = 20;
    const qtyMatch = text.match(/\b\d+\b/);
    if (qtyMatch) qty = parseInt(qtyMatch[0]);

    items = [
      { itemDescription: 'Ergonomic Office Chairs with Adjustable Lumbar Support', quantity: qty, unit: 'pcs' },
      { itemDescription: 'Height-Adjustable Sit-Stand Desks (140x80cm)', quantity: Math.round(qty / 2) || 10, unit: 'pcs' }
    ];
    description = 'Supply and installation of ergonomic seating and height-adjustable workstations for office operations.';
  } else if (text.includes('phone') || text.includes('monitor') || text.includes('screen') || text.includes('electronics')) {
    title = 'Supply of Office Displays and Monitors';
    category = 'Electronics';
    let qty = 15;
    const qtyMatch = text.match(/\b\d+\b/);
    if (qtyMatch) qty = parseInt(qtyMatch[0]);

    items = [
      { itemDescription: '27-inch 4K UHD USB-C Monitors (IPS Panel)', quantity: qty, unit: 'units' },
      { itemDescription: 'HDMI Display Cables (3m)', quantity: qty, unit: 'pcs' }
    ];
    description = 'Request for dual-display setups and connectivity adaptors for workstation expansions.';
  } else if (text.includes('paper') || text.includes('pen') || text.includes('stationery') || text.includes('supplies')) {
    title = 'Annual Bulk Office Stationery Supply';
    category = 'Office Supplies';
    let qty = 100;
    const qtyMatch = text.match(/\b\d+\b/);
    if (qtyMatch) qty = parseInt(qtyMatch[0]);

    items = [
      { itemDescription: 'A4 Printing Paper (80gsm, White, Boxes of 5 Reams)', quantity: qty, unit: 'boxes' },
      { itemDescription: 'Assorted Premium Office Stationery Kit', quantity: Math.round(qty / 10) || 10, unit: 'packs' }
    ];
    description = 'Procurement of general office stationeries, printing materials, and storage logs for standard desk operations.';
  }

  return {
    title,
    description,
    category,
    items,
    deadlineDays,
    vendorCategory: category
  };
};

export const generateAIRFQ = async (prompt) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.log('No GEMINI_API_KEY configured. Using rules-based fallback generator.');
    return generateFallbackRFQ(prompt);
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const systemInstruction = `
      You are an expert procurement assistant. Based on the user prompt, generate a structured Request for Proposal (RFQ) in JSON format.
      Identify the correct category from: 'Office Supplies', 'Electronics', 'IT Equipment', 'Furniture'.
      Break down the requested items into a structured list of components. Estimate logical quantities if not specified.
      Provide a logical title, description, and suggests deadline in days (default to 14).
      The JSON output must match exactly this structure, do not include markdown wrap:
      {
        "title": "String",
        "description": "String",
        "category": "Office Supplies" | "Electronics" | "IT Equipment" | "Furniture",
        "items": [
          {
            "itemDescription": "String",
            "quantity": Number,
            "unit": "units" | "pcs" | "boxes" | "packs"
          }
        ],
        "deadlineDays": Number,
        "vendorCategory": "String"
      }
    `;

    const response = await axios.post(url, {
      contents: [{
        parts: [{
          text: `System Prompt: ${systemInstruction}\nUser Request: ${prompt}`
        }]
      }],
      generationConfig: {
        responseMimeType: "application/json"
      }
    });

    const resultText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (resultText) {
      return JSON.parse(resultText);
    } else {
      throw new Error('Empty response from Gemini');
    }
  } catch (error) {
    console.error('Gemini API call failed, using fallback generator:', error.message);
    return generateFallbackRFQ(prompt);
  }
};
