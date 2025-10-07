import React, { useState, useEffect } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ImageResultCard } from './components/ImageResultCard';
import { generateContentForImage, regenerateTitle, refineContentWithContext } from './services/geminiService';
import type { ImageJob, ImageJobStatus } from './types';

const MAX_IMAGES = 50;

export default function App() {
  const [imageJobs, setImageJobs] = useState<ImageJob[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  useEffect(() => {
    // If we are already processing an image, wait for it to finish.
    if (isProcessing) {
      return;
    }

    // Find the next image in the queue.
    const jobToProcess = imageJobs.find(job => job.status === 'queued');

    // If there are no jobs to process, do nothing.
    if (!jobToProcess) {
      return;
    }

    // Define the async function to process a single job.
    const processJob = async () => {
      setIsProcessing(true);

      try {
        // Set current job status to 'loading'
        setImageJobs(prev => prev.map(j => j.id === jobToProcess.id ? { ...j, status: 'loading' } : j));
        
        const result = await generateContentForImage(jobToProcess.file);
        
        // Update job with results on success
        setImageJobs(prev => prev.map(j => j.id === jobToProcess.id ? { ...j, status: 'success', title: result.title, tags: result.tags } : j));
      } catch (error) {
        console.error('Error processing image:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        // Update job with error message on failure
        setImageJobs(prev => prev.map(j => j.id === jobToProcess.id ? { ...j, status: 'error', error: errorMessage } : j));
      } finally {
        // IMPORTANT: Reset processing state to allow the next job to run.
        setIsProcessing(false);
      }
    };
    
    processJob();

  }, [imageJobs, isProcessing]);

  const handleFilesChange = (files: FileList) => {
    const newFiles = Array.from(files);
    const availableSlots = MAX_IMAGES - imageJobs.length;

    if (newFiles.length > availableSlots) {
      alert(`You can only upload ${availableSlots} more images. The limit is ${MAX_IMAGES}.`);
      return;
    }

    const newJobs: ImageJob[] = newFiles
      .filter(file => file.type.startsWith('image/'))
      .map(file => ({
        id: `${file.name}-${Date.now()}`,
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'queued' as ImageJobStatus,
        title: '',
        tags: '',
        error: '',
      }));

    setImageJobs(prev => [...prev, ...newJobs]);
  };
  
  const removeJob = (id: string) => {
    setImageJobs(prevJobs => {
      const jobToRemove = prevJobs.find(job => job.id === id);
      if (jobToRemove && jobToRemove.previewUrl) {
        URL.revokeObjectURL(jobToRemove.previewUrl);
      }
      return prevJobs.filter(job => job.id !== id);
    });
  };
  
  const retryJob = (id: string) => {
    setImageJobs(prevJobs => prevJobs.map(job => 
        job.id === id ? { ...job, status: 'queued', error: '' } : job
    ));
  };
  
  const handleTitleEdit = async (id: string, words: string, mode: 'add' | 'remove') => {
    const jobToEdit = imageJobs.find(job => job.id === id);
    if (!jobToEdit) return;

    // Set status to loading to show feedback
    setImageJobs(prev => prev.map(j => j.id === id ? { ...j, status: 'loading', error: '' } : j));

    try {
      const result = await regenerateTitle(jobToEdit.file, jobToEdit.title, jobToEdit.tags, mode, words);
      // Update job with the new title and tags on success
      setImageJobs(prev => prev.map(j => j.id === id ? { ...j, status: 'success', title: result.title, tags: result.tags } : j));
    } catch (error) {
      console.error('Error revising content:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      setImageJobs(prev => prev.map(j => j.id === id ? { ...j, status: 'error', error: errorMessage } : j));
    }
  };

  const handleRefine = async (id: string, context: string) => {
    const jobToRefine = imageJobs.find(job => job.id === id);
    if (!jobToRefine) return;

    setImageJobs(prev => prev.map(j => j.id === id ? { ...j, status: 'loading', error: '' } : j));
    
    try {
      const result = await refineContentWithContext(jobToRefine.file, jobToRefine.title, jobToRefine.tags, context);
      setImageJobs(prev => prev.map(j => j.id === id ? { ...j, status: 'success', title: result.title, tags: result.tags } : j));
    } catch (error) {
      console.error('Error refining content:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      setImageJobs(prev => prev.map(j => j.id === id ? { ...j, status: 'error', error: errorMessage } : j));
    }
  };


  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-2 tracking-wide">
            Afthal's AI Stock Photo Assistant
          </h1>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto">
            Upload up to 50 images to automatically generate optimized titles and tags for Adobe Stock using AI.
          </p>
        </header>

        <div className="max-w-4xl mx-auto">
          <ImageUploader onFilesChange={handleFilesChange} disabled={imageJobs.length >= MAX_IMAGES} />
        </div>

        {imageJobs.length > 0 && (
          <div className="mt-12">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {imageJobs.map(job => (
                <ImageResultCard 
                  key={job.id} 
                  job={job} 
                  onRemove={removeJob} 
                  onRetry={retryJob}
                  onTitleEdit={handleTitleEdit}
                  onRefine={handleRefine}
                />
              ))}
            </div>
          </div>
        )}
      </main>
       <footer className="text-center py-6 text-sm text-gray-400">
          <p>© Afthal Hassen</p>
      </footer>
    </div>
  );
}