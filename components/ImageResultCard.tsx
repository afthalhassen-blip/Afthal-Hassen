import React, { useState } from 'react';
import type { ImageJob } from '../types';
import { Loader } from './Loader';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import { CopyIcon, CheckIcon, RetryIcon, TrashIcon, PlusIcon, MinusIcon } from './Icons';

interface ImageResultCardProps {
  job: ImageJob;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  onTitleEdit: (id: string, words: string, mode: 'add' | 'remove') => void;
  onRefine: (id: string, context: string) => void;
}

export const ImageResultCard: React.FC<ImageResultCardProps> = ({ job, onRemove, onRetry, onTitleEdit, onRefine }) => {
  const { isCopied: isTitleCopied, copy: copyTitle } = useCopyToClipboard();
  const { isCopied: areTagsCopied, copy: copyTags } = useCopyToClipboard();
  
  const [editMode, setEditMode] = useState<'remove' | null>(null);
  const [editText, setEditText] = useState('');

  const [showRefineForm, setShowRefineForm] = useState(false);
  const [sentenceInput, setSentenceInput] = useState('');
  const [wordInputs, setWordInputs] = useState(['', '', '']);

  const handleCopyTags = () => {
    copyTags(job.tags);
  };

  const handleCopyTitle = () => {
    copyTitle(job.title);
  };
  
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editText.trim() || !editMode) return;
    onTitleEdit(job.id, editText, editMode);
    setEditMode(null);
    setEditText('');
  };

  const handleRefineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sentence = sentenceInput.trim();
    const words = wordInputs.map(w => w.trim()).filter(Boolean).join(', ');

    if (!sentence && !words) {
      alert("Please provide a description or some words to refine the result.");
      return;
    }
    
    let context = '';
    if (sentence) context += `Sentence description: "${sentence}". `;
    if (words) context += `Keywords to incorporate: "${words}".`;
    
    onRefine(job.id, context.trim());

    setShowRefineForm(false);
    setSentenceInput('');
    setWordInputs(['', '', '']);
  };

  const cancelEdit = () => {
    setEditMode(null);
    setEditText('');
  };

  const cancelRefine = () => {
    setShowRefineForm(false);
    setSentenceInput('');
    setWordInputs(['', '', '']);
  };

  const handleAddWordInput = () => {
    setWordInputs(prev => [...prev, '']);
  };

  const handleWordInputChange = (index: number, value: string) => {
    const newWords = [...wordInputs];
    newWords[index] = value;
    setWordInputs(newWords);
  };

  const isRevising = job.status === 'loading' && !!job.title;

  return (
    <div className="bg-black/20 backdrop-blur-lg border border-white/10 rounded-2xl shadow-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 flex flex-col">
      <div className="relative aspect-video">
        <img src={job.previewUrl} alt={job.file.name} className="w-full h-full object-cover" />
         <button 
            onClick={() => onRemove(job.id)}
            className="absolute top-3 right-3 p-1.5 bg-black bg-opacity-40 rounded-full text-white hover:bg-opacity-60 transition-all"
            aria-label="Remove image"
          >
           <TrashIcon className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 flex-grow flex flex-col">
        {job.status === 'loading' || job.status === 'queued' ? (
          <div className="flex flex-col items-center justify-center flex-grow text-center">
            <Loader />
            <p className="mt-4 text-sm text-gray-300">
              {job.status === 'queued' ? 'Waiting in queue...' : isRevising ? 'Revising...' : 'Generating with AI...'}
            </p>
          </div>
        ) : job.status === 'error' ? (
          <div className="flex flex-col items-center justify-center flex-grow text-center">
            <p className="text-red-400 font-semibold">Operation Failed</p>
            <p className="text-xs text-gray-400 mt-1 mb-4">{job.error}</p>
            <button
              onClick={() => onRetry(job.id)}
              className="flex items-center px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg hover:from-indigo-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500"
            >
              <RetryIcon className="w-4 h-4 mr-2" />
              Retry Generation
            </button>
          </div>
        ) : (
          <>
            <div className="mb-2">
              <div className="flex justify-between items-center mb-1">
                 <h3 className="text-sm font-semibold text-gray-400">Title</h3>
                 <button
                  onClick={handleCopyTitle}
                  className="flex items-center px-3 py-1 text-xs font-medium text-gray-200 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                  aria-label="Copy title"
                >
                  {isTitleCopied ? <CheckIcon className="w-3 h-3 mr-1 text-green-400" /> : <CopyIcon className="w-3 h-3 mr-1" />}
                  {isTitleCopied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-base font-semibold text-white">{job.title}</p>
            </div>
            
            {editMode === 'remove' && (
              <form onSubmit={handleEditSubmit} className="my-2 p-3 bg-black/20 border border-white/10 rounded-lg">
                <label htmlFor={`edit-input-${job.id}`} className="text-xs font-medium text-gray-400">
                  Words to remove:
                </label>
                <input
                  id={`edit-input-${job.id}`}
                  type="text"
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="mt-1 block w-full px-2 py-1.5 text-sm bg-black/20 border border-white/10 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-gray-500"
                  placeholder="e.g., vibrant, close-up"
                  autoFocus
                />
                <div className="flex items-center justify-end mt-2 space-x-2">
                   <button type="button" onClick={cancelEdit} className="px-3 py-1 text-xs font-medium text-gray-200 bg-white/10 rounded-md hover:bg-white/20">
                    Cancel
                  </button>
                  <button type="submit" className="px-3 py-1 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50" disabled={!editText.trim()}>
                    Submit
                  </button>
                </div>
              </form>
            )}

            {showRefineForm && (
              <form onSubmit={handleRefineSubmit} className="my-2 p-3 bg-black/20 border border-white/10 rounded-lg space-y-4">
                <p className="text-sm font-semibold text-gray-300">If needed you can describe in a sentence or describe using words (optional)</p>
                
                <div>
                  <label htmlFor={`sentence-input-${job.id}`} className="text-xs font-medium text-gray-400 mb-1 block">Describe about the image if needed</label>
                  <textarea
                    id={`sentence-input-${job.id}`}
                    value={sentenceInput}
                    onChange={(e) => setSentenceInput(e.target.value)}
                    className="block w-full px-2 py-1.5 text-sm bg-black/20 border border-white/10 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-gray-500"
                    placeholder="e.g., A close-up shot focusing on the texture..."
                    rows={2}
                  />
                </div>
                
                <div>
                  <label className="text-xs font-medium text-gray-400 mb-1 block">Describe using words</label>
                  <div className="space-y-2">
                    {wordInputs.map((word, index) => (
                      <input
                        key={index}
                        type="text"
                        value={word}
                        onChange={(e) => handleWordInputChange(index, e.target.value)}
                        className="block w-full px-2 py-1.5 text-sm bg-black/20 border border-white/10 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-white placeholder-gray-500"
                        placeholder={`Word ${index + 1}`}
                      />
                    ))}
                  </div>
                  <button type="button" onClick={handleAddWordInput} className="flex items-center text-xs mt-2 text-indigo-400 hover:text-indigo-300 font-medium">
                    <PlusIcon className="w-3.5 h-3.5 mr-1" /> Add word
                  </button>
                </div>

                <div className="flex items-center justify-end mt-2 space-x-2">
                  <button type="button" onClick={cancelRefine} className="px-3 py-1 text-xs font-medium text-gray-200 bg-white/10 rounded-md hover:bg-white/20">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-md hover:bg-indigo-700">
                    Update
                  </button>
                </div>
              </form>
            )}
            
            {!editMode && !showRefineForm && (
              <div className="flex items-center space-x-3 my-2">
                 <button onClick={() => setEditMode('remove')} className="flex items-center text-xs font-medium text-rose-400 hover:text-rose-300">
                  <MinusIcon className="w-3.5 h-3.5 mr-1" /> Remove Words
                </button>
                 <button onClick={() => setShowRefineForm(true)} className="flex items-center text-xs font-medium text-indigo-400 hover:text-indigo-300">
                  <PlusIcon className="w-3.5 h-3.5 mr-1" /> Describe Image
                </button>
              </div>
            )}
            
            <div className="flex-grow mt-2">
              <div className="flex justify-between items-center mb-1">
                <h3 className="text-sm font-semibold text-gray-400">Tags</h3>
                <button
                  onClick={handleCopyTags}
                  className="flex items-center px-3 py-1 text-xs font-medium text-gray-200 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                  aria-label="Copy tags"
                >
                  {areTagsCopied ? <CheckIcon className="w-3 h-3 mr-1 text-green-400" /> : <CopyIcon className="w-3 h-3 mr-1" />}
                  {areTagsCopied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <p className="text-sm leading-relaxed text-gray-300 bg-black/20 p-3 rounded-md">
                {job.tags}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};