import fs from "fs";
import path from "path";

/**
 * Uploads an image file to the local directory (public/uploads/)
 * which serves as the robust fallback. Cloudinary or other cloud providers
 * can easily be integrated here.
 */
export async function uploadImage(file: File): Promise<string> {
  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Ensure uploads directory exists
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Generate unique name
    const fileExtension = file.name.split(".").pop() || "png";
    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExtension}`;
    const filepath = path.join(uploadDir, filename);

    // Save the file
    fs.writeFileSync(filepath, buffer);
    
    // Return relative URL for static access
    return `/uploads/${filename}`;
  } catch (error) {
    console.error("❌ Failed saving file to disk:", error);
    throw new Error("Image upload failed");
  }
}
