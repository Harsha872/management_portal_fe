import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log(" MongoDB Connected Successfully");
  } catch (err) {
    console.error(" MongoDB Connection Error:", err.message);
    console.error("Make sure MongoDB is running and MONGO_URL in .env is correct.");
    process.exit(1);
  }
};

export default connectDB;