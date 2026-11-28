// =================================
// RENTMATE - CLOUDINARY IMAGE UPLOAD
// =================================

const CLOUD_NAME = "lqfhp0cl";
const UPLOAD_PRESET = "rentmate_upload";
const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const response = await fetch(UPLOAD_URL, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Image upload failed");
  }

  const data = await response.json();
  return data.secure_url;
}

export async function uploadMultipleImages(files) {
  const imageURLs = [];
  for (const file of files) {
    const imageURL = await uploadImage(file);
    imageURLs.push(imageURL);
  }
  return imageURLs;
}
