import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Plus, Eye, Save, Trash2, GripVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import toast from 'react-hot-toast';
import { useDatabase } from '../contexts/DatabaseContext';
import { QUESTION_TYPES, QUESTION_TYPE_LABELS } from '../types';
import QuestionBuilder from '../components/QuestionBuilder';
import AssessmentPreview from '../components/AssessmentPreview';

const AssessmentBuilder = () => {
  const { jobId } = useParams();
  const { db, isReady } = useDatabase();
  const [assessment, setAssessment] = useState(null);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [showPreview, setShowPreview] = useState(false);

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
        await db.assessments.put(assessmentData);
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
        // Create new assessment if none exists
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

  const handleSaveAssessment = async () => {
    if (!assessment) return;

    try {
      setSaving(true);
      const response = await fetch(`/api/assessments/${jobId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...assessment,
          updatedAt: new Date()
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save assessment');
      }

      const savedAssessment = await response.json();
      
      // Update local database
      await db.assessments.put(savedAssessment);
      
      setAssessment(savedAssessment);
      toast.success('Assessment saved successfully');
    } catch (error) {
      console.error('Error saving assessment:', error);
      toast.error('Failed to save assessment');
    } finally {
      setSaving(false);
    }
  };

  const addSection = () => {
    const newSection = {
      id: Date.now().toString(),
      title: 'New Section',
      questions: []
    };
    
    setAssessment(prev => ({
      ...prev,
      sections: [...prev.sections, newSection]
    }));
  };

  const updateSection = (sectionId, updates) => {
    setAssessment(prev => ({
      ...prev,
      sections: prev.sections.map(section =>
        section.id === sectionId ? { ...section, ...updates } : section
      )
    }));
  };

  const deleteSection = (sectionId) => {
    if (assessment.sections.length <= 1) {
      toast.error('Assessment must have at least one section');
      return;
    }

    setAssessment(prev => ({
      ...prev,
      sections: prev.sections.filter(section => section.id !== sectionId)
    }));

    if (activeSection >= assessment.sections.length - 1) {
      setActiveSection(Math.max(0, assessment.sections.length - 2));
    }
  };

  const addQuestion = (sectionId) => {
    const newQuestion = {
      id: Date.now().toString(),
      type: QUESTION_TYPES.SHORT_TEXT,
      question: '',
      required: false,
      options: [],
      placeholder: '',
      min: null,
      max: null,
      maxLength: null,
      acceptedTypes: [],
      maxSize: null
    };

    setAssessment(prev => ({
      ...prev,
      sections: prev.sections.map(section =>
        section.id === sectionId
          ? { ...section, questions: [...section.questions, newQuestion] }
          : section
      )
    }));
  };

  const updateQuestion = (sectionId, questionId, updates) => {
    setAssessment(prev => ({
      ...prev,
      sections: prev.sections.map(section =>
        section.id === sectionId
          ? {
              ...section,
              questions: section.questions.map(question =>
                question.id === questionId ? { ...question, ...updates } : question
              )
            }
          : section
      )
    }));
  };

  const deleteQuestion = (sectionId, questionId) => {
    setAssessment(prev => ({
      ...prev,
      sections: prev.sections.map(section =>
        section.id === sectionId
          ? {
              ...section,
              questions: section.questions.filter(question => question.id !== questionId)
            }
          : section
      )
    }));
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const { source, destination, type } = result;

    if (type === 'section') {
      const newSections = Array.from(assessment.sections);
      const [reorderedSection] = newSections.splice(source.index, 1);
      newSections.splice(destination.index, 0, reorderedSection);
      
      setAssessment(prev => ({
        ...prev,
        sections: newSections
      }));
    } else if (type === 'question') {
      const sourceSectionId = source.droppableId;
      const destSectionId = destination.droppableId;
      
      if (sourceSectionId === destSectionId) {
        // Reordering within same section
        const section = assessment.sections.find(s => s.id === sourceSectionId);
        const newQuestions = Array.from(section.questions);
        const [reorderedQuestion] = newQuestions.splice(source.index, 1);
        newQuestions.splice(destination.index, 0, reorderedQuestion);
        
        updateSection(sourceSectionId, { questions: newQuestions });
      } else {
        // Moving between sections
        const sourceSection = assessment.sections.find(s => s.id === sourceSectionId);
        const destSection = assessment.sections.find(s => s.id === destSectionId);
        
        const sourceQuestions = Array.from(sourceSection.questions);
        const destQuestions = Array.from(destSection.questions);
        
        const [movedQuestion] = sourceQuestions.splice(source.index, 1);
        destQuestions.splice(destination.index, 0, movedQuestion);
        
        setAssessment(prev => ({
          ...prev,
          sections: prev.sections.map(section => {
            if (section.id === sourceSectionId) {
              return { ...section, questions: sourceQuestions };
            } else if (section.id === destSectionId) {
              return { ...section, questions: destQuestions };
            }
            return section;
          })
        }));
      }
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
        <Link to="/jobs" className="btn btn-primary">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link
            to={`/jobs/${jobId}`}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Assessment Builder
            </h1>
            <p className="text-sm text-gray-600">
              {job ? `For: ${job.title}` : 'Building assessment...'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="btn btn-outline"
          >
            <Eye className="w-4 h-4 mr-2" />
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </button>
          <button
            onClick={handleSaveAssessment}
            disabled={saving}
            className="btn btn-primary"
          >
            {saving ? (
              <>
                <div className="loading w-4 h-4 mr-2"></div>
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Assessment
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Builder */}
        <div className="space-y-6">
          <DragDropContext onDragEnd={handleDragEnd}>
            <div className="space-y-4">
              {assessment.sections.map((section, sectionIndex) => (
                <div key={section.id} className="card">
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <GripVertical className="w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          value={section.title}
                          onChange={(e) => updateSection(section.id, { title: e.target.value })}
                          className="text-lg font-semibold text-gray-900 bg-transparent border-none outline-none"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => addQuestion(section.id)}
                          className="btn btn-outline btn-sm"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Add Question
                        </button>
                        {assessment.sections.length > 1 && (
                          <button
                            onClick={() => deleteSection(section.id)}
                            className="btn btn-danger btn-sm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <Droppable droppableId={section.id} type="question">
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`p-4 space-y-4 ${
                          snapshot.isDraggedOver ? 'bg-blue-50' : ''
                        }`}
                      >
                        {section.questions.map((question, questionIndex) => (
                          <Draggable
                            key={question.id}
                            draggableId={question.id}
                            index={questionIndex}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`${
                                  snapshot.isDragging ? 'opacity-50' : ''
                                }`}
                              >
                                <QuestionBuilder
                                  question={question}
                                  onUpdate={(updates) => updateQuestion(section.id, question.id, updates)}
                                  onDelete={() => deleteQuestion(section.id, question.id)}
                                  dragHandleProps={provided.dragHandleProps}
                                />
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                        
                        {section.questions.length === 0 && (
                          <div className="text-center py-8 text-gray-500">
                            <p className="text-sm">No questions yet. Click "Add Question" to get started.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </Droppable>
                </div>
              ))}
            </div>
          </DragDropContext>

          <button
            onClick={addSection}
            className="btn btn-outline w-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Section
          </button>
        </div>

        {/* Preview */}
        {showPreview && (
          <div className="lg:sticky lg:top-6">
            <AssessmentPreview assessment={assessment} />
          </div>
        )}
      </div>
    </div>
  );
};

export default AssessmentBuilder;


