const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export interface UploadOptions {
  onProgress?: (percent: number) => void;
}

export interface UploadImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
}

export interface UploadVideoResult {
  url: string;
  publicId: string;
  duration: number;
  bytes: number;
  format: string;
}

export interface CldOptions {
  width?: number;
  height?: number;
  crop?: string;
  dpr?: number | string;
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
}

type MaybeUrl = string | null | undefined;

if (!CLOUD_NAME || !UPLOAD_PRESET) {
  console.warn(
    "[Cloudinary] VITE_CLOUDINARY_CLOUD_NAME atau VITE_CLOUDINARY_UPLOAD_PRESET belum di-set di .env",
  );
}

export async function uploadImage(
  file: Blob,
  { onProgress }: UploadOptions = {},
): Promise<UploadImageResult> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error("Cloudinary belum dikonfigurasi");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const json = JSON.parse(xhr.responseText);
        resolve({
          url: json.secure_url,
          publicId: json.public_id,
          width: json.width,
          height: json.height,
          bytes: json.bytes,
          format: json.format,
        });
      } else {
        reject(new Error(`Upload gagal (${xhr.status}): ${xhr.responseText}`));
      }
    };

    xhr.onerror = () => reject(new Error("Upload error / network"));
    xhr.send(formData);
  });
}

export async function uploadVideo(
  file: Blob,
  { onProgress }: UploadOptions = {},
): Promise<UploadVideoResult> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error("Cloudinary belum dikonfigurasi");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const json = JSON.parse(xhr.responseText);
        resolve({
          url: json.secure_url,
          publicId: json.public_id,
          duration: json.duration,
          bytes: json.bytes,
          format: json.format,
        });
      } else {
        reject(new Error(`Upload video gagal (${xhr.status}): ${xhr.responseText}`));
      }
    };

    xhr.onerror = () => reject(new Error("Upload error / network"));
    xhr.send(formData);
  });
}

export function cldUrl<T extends MaybeUrl>(url: T, opts: CldOptions = {}): T | string {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("/upload/")) return url;

  const steps: string[] = [];
  if (opts.cropWidth != null && opts.cropHeight != null) {
    const x = opts.cropX ?? 0;
    const y = opts.cropY ?? 0;
    steps.push(`c_crop,x_${x},y_${y},w_${opts.cropWidth},h_${opts.cropHeight},fl_relative`);
  }

  const transforms = ["f_auto", "q_auto"];
  if (opts.width) transforms.push(`w_${opts.width}`);
  if (opts.height) transforms.push(`h_${opts.height}`);
  if (opts.crop) transforms.push(`c_${opts.crop}`);
  if (opts.dpr) transforms.push(`dpr_${opts.dpr}`);
  steps.push(transforms.join(","));

  const parts = url.split("/upload/");
  if (parts.length !== 2) return url;
  return `${parts[0]}/upload/${steps.join("/")}/${parts[1]}`;
}

export function cldVideoUrl<T extends MaybeUrl>(
  url: T,
  opts: Pick<CldOptions, "width" | "height"> = {},
): T | string {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("/upload/")) return url;

  const transforms = ["f_auto", "q_auto"];
  if (opts.width) transforms.push(`w_${opts.width}`);
  if (opts.height) transforms.push(`h_${opts.height}`);
  const transformStr = transforms.join(",");
  const parts = url.split("/upload/");
  if (parts.length !== 2) return url;
  return `${parts[0]}/upload/${transformStr}/${parts[1]}`;
}

export function cldVideoPoster<T extends MaybeUrl>(
  url: T,
  opts: Pick<CldOptions, "width" | "height"> = {},
): T | string {
  if (!url || typeof url !== "string") return url;
  if (!url.includes("/upload/")) return url;

  const transforms = ["so_0", "f_auto", "q_auto"];
  if (opts.width) transforms.push(`w_${opts.width}`);
  if (opts.height) transforms.push(`h_${opts.height}`);
  const transformStr = transforms.join(",");
  const parts = url.split("/upload/");
  if (parts.length !== 2) return url;
  const withTransform = `${parts[0]}/upload/${transformStr}/${parts[1]}`;
  return withTransform.replace(/\.(mp4|mov|webm|mkv|avi)(\?.*)?$/i, ".jpg$2");
}
