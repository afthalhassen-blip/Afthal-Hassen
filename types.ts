
export type ImageJobStatus = 'queued' | 'loading' | 'success' | 'error';

export interface ImageJob {
  id: string;
  file: File;
  previewUrl: string;
  status: ImageJobStatus;
  title: string;
  tags: string;
  error: string;
}
