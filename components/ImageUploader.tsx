import React, { useCallback, useState } from 'react';
import { UploadIcon } from './Icons';

interface ImageUploaderProps {
  onFilesChange: (files: FileList) => void;
  disabled: boolean;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onFilesChange, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!disabled && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesChange(e.dataTransfer.files);
    }
  }, [onFilesChange, disabled]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesChange(e.target.files);
      // Reset input value to allow re-uploading the same file
      e.target.value = '';
    }
  };

  const baseClasses = "flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-2xl cursor-pointer transition-colors duration-300 ease-in-out";
  const disabledClasses = "bg-black/30 border-gray-600 cursor-not-allowed opacity-50";
  const enabledClasses = "bg-black/10 backdrop-blur-sm border-white/20 hover:bg-black/20 hover:border-white/30";
  const draggingClasses = "border-indigo-400 bg-indigo-500/10";

  return (
    <label
      htmlFor="dropzone-file"
      className={`${baseClasses} ${disabled ? disabledClasses : isDragging ? draggingClasses : enabledClasses}`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
        <UploadIcon className="w-10 h-10 mb-4 text-gray-400" />
        {disabled ? (
           <p className="mb-2 text-sm text-gray-300">
            <span className="font-semibold text-white">Maximum limit reached</span>
          </p>
        ) : (
          <>
            <p className="mb-2 text-sm text-gray-300">
              <span className="font-semibold text-white">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-gray-400">PNG, JPG, or WEBP (MAX 50 images)</p>
          </>
        )}
      </div>
      <input 
        id="dropzone-file" 
        type="file" 
        className="hidden" 
        multiple 
        accept="image/png, image/jpeg, image/webp"
        onChange={handleFileSelect}
        disabled={disabled}
      />
    </label>
  );
};