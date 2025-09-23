import React from 'react';
import { GripVertical, Trash2, Plus, X } from 'lucide-react';
import { QUESTION_TYPES, QUESTION_TYPE_LABELS } from '../types';

const QuestionBuilder = ({ question, onUpdate, onDelete, dragHandleProps, allQuestions = [] }) => {
  const handleTypeChange = (newType) => {
    const updates = { type: newType };
    
    // Reset type-specific fields
    if (newType === QUESTION_TYPES.SINGLE_CHOICE || newType === QUESTION_TYPES.MULTI_CHOICE) {
      updates.options = question.options.length > 0 ? question.options : ['Option 1'];
    } else if (newType === QUESTION_TYPES.NUMERIC) {
      updates.min = question.min || 0;
      updates.max = question.max || 100;
    } else if (newType === QUESTION_TYPES.FILE_UPLOAD) {
      updates.acceptedTypes = question.acceptedTypes.length > 0 ? question.acceptedTypes : ['.pdf', '.doc', '.docx'];
      updates.maxSize = question.maxSize || '5MB';
    } else {
      updates.maxLength = question.maxLength || 255;
    }
    
    onUpdate(updates);
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...question.options];
    newOptions[index] = value;
    onUpdate({ options: newOptions });
  };

  const addOption = () => {
    const newOptions = [...question.options, `Option ${question.options.length + 1}`];
    onUpdate({ options: newOptions });
  };

  const removeOption = (index) => {
    if (question.options.length <= 1) return;
    const newOptions = question.options.filter((_, i) => i !== index);
    onUpdate({ options: newOptions });
  };

  const renderQuestionInputs = () => {
    switch (question.type) {
      case QUESTION_TYPES.SINGLE_CHOICE:
      case QUESTION_TYPES.MULTI_CHOICE:
        return (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">Options</label>
            {question.options.map((option, index) => (
              <div key={index} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={option}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  className="input flex-1"
                  placeholder={`Option ${index + 1}`}
                />
                {question.options.length > 1 && (
                  <button
                    onClick={() => removeOption(index)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              onClick={addOption}
              className="btn btn-outline btn-sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Option
            </button>
          </div>
        );

      case QUESTION_TYPES.NUMERIC:
        return (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Minimum</label>
              <input
                type="number"
                value={question.min || ''}
                onChange={(e) => onUpdate({ min: parseInt(e.target.value) || null })}
                className="input"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Maximum</label>
              <input
                type="number"
                value={question.max || ''}
                onChange={(e) => onUpdate({ max: parseInt(e.target.value) || null })}
                className="input"
                placeholder="100"
              />
            </div>
          </div>
        );

      case QUESTION_TYPES.SHORT_TEXT:
      case QUESTION_TYPES.LONG_TEXT:
        return (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Length</label>
            <input
              type="number"
              value={question.maxLength || ''}
              onChange={(e) => onUpdate({ maxLength: parseInt(e.target.value) || null })}
              className="input"
              placeholder="255"
            />
          </div>
        );

      case QUESTION_TYPES.FILE_UPLOAD:
        return (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Accepted File Types</label>
              <div className="flex flex-wrap gap-2">
                {question.acceptedTypes.map((type, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    {type}
                    <button
                      onClick={() => {
                        const newTypes = question.acceptedTypes.filter((_, i) => i !== index);
                        onUpdate({ acceptedTypes: newTypes });
                      }}
                      className="ml-1 text-blue-600 hover:text-blue-800"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <button
                  onClick={() => {
                    const newType = prompt('Enter file extension (e.g., .pdf):');
                    if (newType && !question.acceptedTypes.includes(newType)) {
                      onUpdate({ acceptedTypes: [...question.acceptedTypes, newType] });
                    }
                  }}
                  className="btn btn-outline btn-sm"
                >
                  <Plus className="w-3 h-3 mr-1" />
                  Add Type
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max File Size</label>
              <input
                type="text"
                value={question.maxSize || ''}
                onChange={(e) => onUpdate({ maxSize: e.target.value })}
                className="input"
                placeholder="5MB"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white">
      <div className="flex items-start space-x-3">
        <div {...dragHandleProps} className="mt-2 cursor-move">
          <GripVertical className="w-4 h-4 text-gray-400" />
        </div>
        
        <div className="flex-1 space-y-4">
          {/* Question Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Type</label>
            <select
              value={question.type}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="select"
            >
              {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {/* Question Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Text *</label>
            <textarea
              value={question.question}
              onChange={(e) => onUpdate({ question: e.target.value })}
              className="textarea"
              rows={2}
              placeholder="Enter your question..."
            />
          </div>

          {/* Placeholder */}
          {(question.type === QUESTION_TYPES.SHORT_TEXT || question.type === QUESTION_TYPES.LONG_TEXT) && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Placeholder</label>
              <input
                type="text"
                value={question.placeholder || ''}
                onChange={(e) => onUpdate({ placeholder: e.target.value })}
                className="input"
                placeholder="Enter placeholder text..."
              />
            </div>
          )}

          {/* Type-specific inputs */}
          {renderQuestionInputs()}

          {/* Required checkbox */}
          <div className="flex items-center">
            <input
              type="checkbox"
              id={`required-${question.id}`}
              checked={question.required}
              onChange={(e) => onUpdate({ required: e.target.checked })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor={`required-${question.id}`} className="ml-2 text-sm text-gray-700">
              Required question
            </label>
          </div>

          {/* Conditional visibility */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Show only if question</label>
              <select
                value={question.dependsOnQuestionId || ''}
                onChange={(e) => onUpdate({ dependsOnQuestionId: e.target.value || null })}
                className="select w-full"
              >
                <option value="">Always visible</option>
                {allQuestions
                  .filter((q) => q.id !== question.id)
                  .map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.question?.slice(0, 60) || '(Untitled question)'}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">equals value</label>
              <input
                type="text"
                value={question.showWhenEquals ?? ''}
                onChange={(e) => onUpdate({ showWhenEquals: e.target.value })}
                className="input w-full"
                placeholder="e.g., Yes, JavaScript, 5"
              />
              <p className="text-xs text-gray-500 mt-1">For multi-select, matches any selected option.</p>
            </div>
          </div>
        </div>

        <button
          onClick={onDelete}
          className="mt-2 text-red-600 hover:text-red-800"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default QuestionBuilder;





