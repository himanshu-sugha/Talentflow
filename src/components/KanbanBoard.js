import React from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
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
          className={`bg-white border border-gray-200 rounded-lg p-4 mb-3 shadow-sm hover:shadow transition-all duration-200 ${
            snapshot.isDragging ? 'shadow-lg ring-2 ring-blue-200 scale-[1.01]' : ''
          }`}
        >
          <div className="flex items-start space-x-3">
            <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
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
      <div className="rounded-xl border border-gray-200 bg-gray-50/80 h-full overflow-hidden">
        <div className="sticky top-0 z-10 bg-white/90 backdrop-blur px-4 py-3 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ backgroundColor: CANDIDATE_STAGE_COLORS[stage] }}
            />
            <h3 className="font-semibold text-gray-900 tracking-tight">
              {CANDIDATE_STAGE_LABELS[stage]}
            </h3>
          </div>
          <span
            className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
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
              className={`p-3 min-h-[240px] transition-colors duration-200 ${
                snapshot.isDraggingOver ? 'bg-blue-50/60' : ''
              }`}
            >
              {([...candidates]
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
              ).map((candidate, index) => (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  index={index}
                />
              ))}
              {provided.placeholder}

              {candidates.length === 0 && (
                <div className="text-center py-10 text-gray-500">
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-5">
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

