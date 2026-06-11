import mongoose from 'mongoose';

const passwords = [
  'vendorbridge',
  'vendorbridge123',
  'vendorbridge38',
  'dhruvnakrani38_db_user',
  'dhruvnakrani38',
  'password'
];

const testConnection = async () => {
  for (const pw of passwords) {
    const encodedPw = encodeURIComponent(pw);
    const uri = `mongodb+srv://dhruvnakrani38_db_user:${encodedPw}@cluster0.pm891cn.mongodb.net/vendorbridge?appName=Cluster0`;
    console.log(`Testing password: ${pw}...`);
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
      console.log(`SUCCESS! Connected with password: ${pw}`);
      await mongoose.disconnect();
      process.exit(0);
    } catch (err) {
      console.log(`FAILED: ${err.message}`);
    }
  }
  console.log('All tested passwords failed.');
  process.exit(1);
};

testConnection();
