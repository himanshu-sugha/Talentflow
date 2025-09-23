import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, CheckCircle, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { useDatabase } from '../contexts/DatabaseContext';
import { QUESTION_TYPES } from '../types';

const AssessmentForm = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { db, isReady } = useDatabase();
  const [assessment, setAssessment] = useState(null);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [responses, setResponses] = useState({});

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
    getValues
  } = useForm();

  useEffect(() => {
    if (!isReady) return;
    fetchAssessment();
    fetchJob();
  }, [isReady, jobId]);

  const fetchAssessment = async () => {
    try {
      setLoading(true);
      
      // Try to fetch from API first
      const response = await fetch(`/api/assessments/${jobId}`);
      if (response.ok) {
        const assessmentData = await response.json();
        setAssessment(assessmentData);
        return;
      }
    } catch (error) {
      console.log('API fetch failed, trying local database');
    }

    // Fallback to local database
    try {
      const localAssessment = await db.assessments.get(jobId);
      if (localAssessment) {
        setAssessment(localAssessment);
      } else {
        // Create a minimal assessment so candidates can proceed
        const newAssessment = {
          jobId,
          sections: [
            {
              id: Date.now().toString(),
              title: 'General Information',
              questions: []
            }
          ],
          createdAt: new Date(),
          updatedAt: new Date()
        };
        await db.assessments.put(newAssessment);
        setAssessment(newAssessment);
      }
    } catch (error) {
      console.error('Error fetching assessment:', error);
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  const fetchJob = async () => {
    try {
      const response = await fetch(`/api/jobs/${jobId}`);
      if (response.ok) {
        const jobData = await response.json();
        setJob(jobData);
      }
    } catch (error) {
      console.error('Error fetching job:', error);
      const localJob = await db.jobs.get(jobId);
      setJob(localJob);
    }
  };

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);
      
      const response = await fetch(`/api/assessments/${jobId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          candidateId: 'demo-candidate-1', // In real app, this would come from auth
          responses: data
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to submit assessment');
      }

      const result = await response.json();
      
      // Store response locally
      await db.assessmentResponses.add({
        id: result.id,
        assessmentId: jobId,
        candidateId: 'demo-candidate-1',
        responses: data,
        submittedAt: new Date()
      });
      
      toast.success('Assessment submitted successfully!');
      navigate(`/jobs/${jobId}`);
    } catch (error) {
      console.error('Error submitting assessment:', error);
      toast.error('Failed to submit assessment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = (questionId, event) => {
    const file = event.target.files[0];
    if (file) {
      setValue(questionId, file);
      setResponses(prev => ({ ...prev, [questionId]: file.name }));
    }
  };

  const isQuestionVisible = (question) => {
    if (!question.dependsOnQuestionId) return true;
    const dependsValue = watch(question.dependsOnQuestionId);
    if (Array.isArray(dependsValue)) {
      return dependsValue.includes(question.showWhenEquals);
    }
    return String(dependsValue ?? '') === String(question.showWhenEquals ?? '');
  };

  const renderQuestion = (question, questionIndex) => {
    if (!isQuestionVisible(question)) {
      return null;
    }
    const questionNumber = questionIndex + 1;
    const fieldName = question.id;

    switch (question.type) {
      case QUESTION_TYPES.SINGLE_CHOICE:
        return (
          <div key={question.id} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {questionNumber}. {question.question}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <div className="space-y-2">
              {question.options.map((option, index) => (
                <label key={index} className="flex items-center">
                  <input
                    type="radio"
                    value={option}
                    {...register(fieldName, { 
                      required: question.required ? 'This question is required' : false 
                    })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">{option}</span>
                </label>
              ))}
            </div>
            {errors[fieldName] && (
              <p className="text-sm text-red-600">{errors[fieldName].message}</p>
            )}
          </div>
        );

      case QUESTION_TYPES.MULTI_CHOICE:
        return (
          <div key={question.id} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {questionNumber}. {question.question}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <div className="space-y-2">
              {question.options.map((option, index) => (
                <label key={index} className="flex items-center">
                  <input
                    type="checkbox"
                    value={option}
                    {...register(fieldName, { 
                      required: question.required ? 'This question is required' : false 
                    })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700">{option}</span>
                </label>
              ))}
            </div>
            {errors[fieldName] && (
              <p className="text-sm text-red-600">{errors[fieldName].message}</p>
            )}
          </div>
        );

      case QUESTION_TYPES.SHORT_TEXT:
        return (
          <div key={question.id} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {questionNumber}. {question.question}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="text"
              placeholder={question.placeholder || 'Enter your answer...'}
              maxLength={question.maxLength}
              {...register(fieldName, { 
                required: question.required ? 'This question is required' : false,
                maxLength: question.maxLength ? {
                  value: question.maxLength,
                  message: `Maximum ${question.maxLength} characters allowed`
                } : undefined
              })}
              className={`input ${errors[fieldName] ? 'border-red-500' : ''}`}
            />
            {question.maxLength && (
              <p className="text-xs text-gray-500">
                Maximum {question.maxLength} characters
              </p>
            )}
            {errors[fieldName] && (
              <p className="text-sm text-red-600">{errors[fieldName].message}</p>
            )}
          </div>
        );

      case QUESTION_TYPES.LONG_TEXT:
        return (
          <div key={question.id} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {questionNumber}. {question.question}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <textarea
              placeholder={question.placeholder || 'Enter your answer...'}
              maxLength={question.maxLength}
              rows={4}
              {...register(fieldName, { 
                required: question.required ? 'This question is required' : false,
                maxLength: question.maxLength ? {
                  value: question.maxLength,
                  message: `Maximum ${question.maxLength} characters allowed`
                } : undefined
              })}
              className={`textarea ${errors[fieldName] ? 'border-red-500' : ''}`}
            />
            {question.maxLength && (
              <p className="text-xs text-gray-500">
                Maximum {question.maxLength} characters
              </p>
            )}
            {errors[fieldName] && (
              <p className="text-sm text-red-600">{errors[fieldName].message}</p>
            )}
          </div>
        );

      case QUESTION_TYPES.NUMERIC:
        return (
          <div key={question.id} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {questionNumber}. {question.question}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="number"
              min={question.min}
              max={question.max}
              placeholder="Enter a number"
              {...register(fieldName, { 
                required: question.required ? 'This question is required' : false,
                min: question.min !== null ? {
                  value: question.min,
                  message: `Minimum value is ${question.min}`
                } : undefined,
                max: question.max !== null ? {
                  value: question.max,
                  message: `Maximum value is ${question.max}`
                } : undefined
              })}
              className={`input ${errors[fieldName] ? 'border-red-500' : ''}`}
            />
            {(question.min !== null || question.max !== null) && (
              <p className="text-xs text-gray-500">
                {question.min !== null && question.max !== null
                  ? `Range: ${question.min} - ${question.max}`
                  : question.min !== null
                  ? `Minimum: ${question.min}`
                  : `Maximum: ${question.max}`
                }
              </p>
            )}
            {errors[fieldName] && (
              <p className="text-sm text-red-600">{errors[fieldName].message}</p>
            )}
          </div>
        );

      case QUESTION_TYPES.FILE_UPLOAD:
        return (
          <div key={question.id} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {questionNumber}. {question.question}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
              <input
                type="file"
                accept={question.acceptedTypes.join(',')}
                onChange={(e) => handleFileUpload(fieldName, e)}
                className="hidden"
                id={`file-${fieldName}`}
                {...register(fieldName, { 
                  required: question.required ? 'This question is required' : false 
                })}
              />
              <label htmlFor={`file-${fieldName}`} className="cursor-pointer">
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-2">
                  {responses[fieldName] ? responses[fieldName] : 'Click to upload or drag and drop'}
                </p>
                <p className="text-xs text-gray-500">
                  {question.acceptedTypes.join(', ')} (max {question.maxSize})
                </p>
              </label>
            </div>
            {errors[fieldName] && (
              <p className="text-sm text-red-600">{errors[fieldName].message}</p>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading"></div>
        <span className="ml-2 text-gray-600">Loading assessment...</span>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Assessment Not Found</h2>
        <p className="text-gray-600 mb-6">The assessment you're looking for doesn't exist.</p>
        <button
          onClick={() => navigate(`/jobs/${jobId}`)}
          className="btn btn-primary"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Job
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate(`/jobs/${jobId}`)}
          className="text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assessment</h1>
          <p className="text-sm text-gray-600">
            {job ? `For: ${job.title}` : 'Complete the assessment below'}
          </p>
        </div>
      </div>

      {/* Assessment Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {assessment.sections.map((section, sectionIndex) => (
          <div key={section.id} className="card p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 border-b border-gray-200 pb-4">
              {section.title}
            </h2>
            
            <div className="space-y-6">
              {section.questions.map((question, questionIndex) => 
                renderQuestion(question, questionIndex)
              )}
            </div>
          </div>
        ))}

        {/* Submit Button */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-gray-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">
                Please review your answers before submitting. You won't be able to edit them after submission.
              </span>
            </div>
            
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary btn-lg"
            >
              {submitting ? (
                <>
                  <div className="loading w-4 h-4 mr-2"></div>
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Submit Assessment
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AssessmentForm;





