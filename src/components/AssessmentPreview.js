import React from 'react';
import { Eye, CheckCircle, Circle, Upload } from 'lucide-react';
import { QUESTION_TYPES } from '../types';

const AssessmentPreview = ({ assessment }) => {
  const renderQuestion = (question, questionIndex) => {
    const questionNumber = questionIndex + 1;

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
                    name={`preview-${question.id}`}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                    disabled
                  />
                  <span className="ml-2 text-sm text-gray-700">{option}</span>
                </label>
              ))}
            </div>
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
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    disabled
                  />
                  <span className="ml-2 text-sm text-gray-700">{option}</span>
                </label>
              ))}
            </div>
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
              className="input"
              disabled
            />
            {question.maxLength && (
              <p className="text-xs text-gray-500">
                Maximum {question.maxLength} characters
              </p>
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
              className="textarea"
              disabled
            />
            {question.maxLength && (
              <p className="text-xs text-gray-500">
                Maximum {question.maxLength} characters
              </p>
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
              className="input"
              disabled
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
          </div>
        );

      case QUESTION_TYPES.FILE_UPLOAD:
        return (
          <div key={question.id} className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">
              {questionNumber}. {question.question}
              {question.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">Click to upload or drag and drop</p>
              <p className="text-xs text-gray-500">
                {question.acceptedTypes.join(', ')} (max {question.maxSize})
              </p>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (!assessment || !assessment.sections) {
    return (
      <div className="card p-6">
        <div className="text-center text-gray-500">
          <Eye className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No assessment to preview</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-center space-x-2 mb-6">
        <Eye className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Live Preview</h3>
      </div>

      <div className="space-y-8">
        {assessment.sections.map((section, sectionIndex) => (
          <div key={section.id} className="space-y-4">
            <h4 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-2">
              {section.title}
            </h4>
            
            {section.questions.length > 0 ? (
              <div className="space-y-6">
                {section.questions.map((question, questionIndex) => 
                  renderQuestion(question, questionIndex)
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p className="text-sm">No questions in this section</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {assessment.sections.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <Eye className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No sections yet</h3>
          <p className="text-sm">Add sections and questions to see the preview</p>
        </div>
      )}

      <div className="mt-8 p-4 bg-blue-50 rounded-lg">
        <div className="flex items-center space-x-2 text-blue-800">
          <CheckCircle className="w-4 h-4" />
          <span className="text-sm font-medium">Preview Mode</span>
        </div>
        <p className="text-xs text-blue-600 mt-1">
          This is how candidates will see the assessment. Form fields are disabled for preview.
        </p>
      </div>
    </div>
  );
};

export default AssessmentPreview;






