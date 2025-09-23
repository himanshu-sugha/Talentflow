import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { JOB_STATUS } from '../types';

const JobModal = ({ job, onSave, onClose }) => {
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const isEditing = !!job;
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch
  } = useForm({
    defaultValues: {
      title: job?.title || '',
      slug: job?.slug || '',
      status: job?.status || JOB_STATUS.ACTIVE,
      tags: job?.tags || []
    }
  });

  const watchedTitle = watch('title');
  const watchedSlug = watch('slug');

  // Auto-generate slug from title
  useEffect(() => {
    if (!isEditing && watchedTitle) {
      const slug = watchedTitle
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      setValue('slug', slug);
    }
  }, [watchedTitle, isEditing, setValue]);

  // Async unique slug validation
  useEffect(() => {
    let active = true;
    const validate = async () => {
      if (!watchedSlug) return;
      try {
        const params = new URLSearchParams({ slug: watchedSlug });
        if (isEditing && job?.id) params.set('excludeId', job.id);
        const res = await fetch(`/api/jobs/check-slug?${params.toString()}`);
        const data = await res.json();
        if (!active) return;
        if (data.exists) {
          setValue('slug', watchedSlug, { shouldValidate: true, shouldDirty: true });
        }
      } catch {}
    };
    validate();
    return () => { active = false; };
  }, [watchedSlug, isEditing, job, setValue]);

  // Initialize tags
  useEffect(() => {
    if (job?.tags) {
      setTags(job.tags);
    }
  }, [job]);

  const handleAddTag = (e) => {
    e.preventDefault();
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      const newTags = [...tags, tagInput.trim()];
      setTags(newTags);
      setValue('tags', newTags);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    const newTags = tags.filter(tag => tag !== tagToRemove);
    setTags(newTags);
    setValue('tags', newTags);
  };

  const onSubmit = async (data) => {
    if (submitting) return;
    setSubmitting(true);
    const payload = { ...data, tags };
    try {
      if (isEditing) {
        await onSave(job.id, payload);
      } else {
        await onSave(payload);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl bg-white rounded-lg shadow-xl">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {isEditing ? 'Edit Job' : 'Create New Job'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Job Title *
            </label>
            <input
              type="text"
              {...register('title', { required: 'Job title is required' })}
              className={`input ${errors.title ? 'border-red-500' : ''}`}
              placeholder="Enter job title"
            />
            {errors.title && (
              <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              URL Slug *
            </label>
            <input
              type="text"
              {...register('slug', { 
                required: 'URL slug is required',
                pattern: {
                  value: /^[a-z0-9-]+$/,
                  message: 'Slug can only contain lowercase letters, numbers, and hyphens'
                },
                validate: async (value) => {
                  if (!value) return true;
                  try {
                    const params = new URLSearchParams({ slug: value });
                    if (isEditing && job?.id) params.set('excludeId', job.id);
                    const res = await fetch(`/api/jobs/check-slug?${params.toString()}`);
                    const data = await res.json();
                    return data.exists ? 'This slug is already taken' : true;
                  } catch {
                    return true;
                  }
                }
              })}
              className={`input ${errors.slug ? 'border-red-500' : ''}`}
              placeholder="job-url-slug"
            />
            {errors.slug && (
              <p className="mt-1 text-sm text-red-600">{errors.slug.message}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              This will be used in the job URL: /jobs/{watch('slug')}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Status
            </label>
            <select
              {...register('status')}
              className="select"
            >
              <option value={JOB_STATUS.ACTIVE}>Active</option>
              <option value={JOB_STATUS.ARCHIVED}>Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tags
            </label>
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddTag(e)}
                  className="input flex-1"
                  placeholder="Add a tag and press Enter"
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="btn btn-outline"
                >
                  Add
                </button>
              </div>
              
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="ml-2 text-blue-600 hover:text-blue-800"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`btn btn-primary ${submitting ? 'opacity-60 cursor-not-allowed' : ''}`}
              disabled={submitting}
            >
              {isEditing ? 'Update Job' : 'Create Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default JobModal;

