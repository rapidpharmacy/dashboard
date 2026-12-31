import { NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";

export async function GET() {
  const configured = isMongoConfigured();
  if (!configured) {
    return NextResponse.json({
      configured: false,
      connected: false,
      source: "demo",
      message: "MONGODB_URI is not set. Running in Demo Mode.",
    });
  }

  try {
    await connectToDatabase();
    return NextResponse.json({
      configured: true,
      connected: true,
      source: "mongodb",
      message: "Connected to MongoDB Atlas.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        configured: true,
        connected: false,
        source: "demo",
        message: error instanceof Error ? error.message : "Failed to connect to MongoDB.",
      },
      { status: 500 }
    );
  }
}
