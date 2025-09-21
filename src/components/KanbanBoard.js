import React from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { CANDIDATE_STAGES, CANDIDATE_STAGE_LABELS, CANDIDATE_STAGE_COLORS } from '../types';
import { User, Mail, Calendar } from 'lucide-react';

const KanbanBoard = ({ candidates, onStageChange }) => {
  const groupedCandidates = candidates.reduce((acc, candidate) => {
    if (!acc[candidate.stage]) {
      acc[candidate.stage] = [];
    }
    acc[candidate.stage].push(candidate);
    return acc;
  }, {});

  const handleDragEnd = (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const newStage = destination.droppableId;
    const candidateId = draggableId;

    onStageChange(candidateId, newStage);
  };

  const CandidateCard = ({ candidate, index }) => (
    <Draggable draggableId={candidate.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`card p-4 mb-3 transition-all ${
            snapshot.isDragging ? 'dragging' : ''
          }`}
        >
          <div className="flex items-start space-x-3">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-gray-900 truncate">
                {candidate.name}
              </h4>
              <div className="mt-1 space-y-1">
                <div className="flex items-center text-sm text-gray-600">
                  <Mail className="w-3 h-3 mr-1" />
                  <span className="truncate">{candidate.email}</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Calendar className="w-3 h-3 mr-1" />
                  <span>{new Date(candidate.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );

  const StageColumn = ({ stage, candidates }) => (
    <div className="flex-1 min-w-0">
      <div className="bg-gray-50 rounded-lg p-4 h-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-gray-900">
            {CANDIDATE_STAGE_LABELS[stage]}
          </h3>
          <span
            className="badge"
            style={{
              backgroundColor: CANDIDATE_STAGE_COLORS[stage] + '20',
              color: CANDIDATE_STAGE_COLORS[stage]
            }}
          >
            {candidates.length}
          </span>
        </div>
        
        <Droppable droppableId={stage}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`min-h-[200px] transition-colors ${
                snapshot.isDraggedOver ? 'drag-over' : ''
              }`}
            >
              {candidates.map((candidate, index) => (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  index={index}
                />
              ))}
              {provided.placeholder}
              
              {candidates.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No candidates</p>
                </div>
              )}
            </div>
          )}
        </Droppable>
      </div>
    </div>
  );

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Object.values(CANDIDATE_STAGES).map((stage) => (
          <StageColumn
            key={stage}
            stage={stage}
            candidates={groupedCandidates[stage] || []}
          />
        ))}
      </div>
    </DragDropContext>
  );
};

export default KanbanBoard;

