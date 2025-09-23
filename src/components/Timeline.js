import React from 'react';
import { Calendar, User, MessageSquare } from 'lucide-react';
import { CANDIDATE_STAGE_LABELS, CANDIDATE_STAGE_COLORS } from '../types';
import { format } from 'date-fns';

const Timeline = ({ timeline }) => {
  if (!timeline || timeline.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No activity yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {timeline.map((entry, index) => (
        <div key={entry.id} className="flex space-x-4">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              {entry.stage ? (
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: CANDIDATE_STAGE_COLORS[entry.stage] }}
                />
              ) : (
                <MessageSquare className="w-4 h-4 text-blue-600" />
              )}
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h4 className="text-sm font-medium text-gray-900">
                {entry.stage ? CANDIDATE_STAGE_LABELS[entry.stage] : 'Note Added'}
              </h4>
              <span className="text-xs text-gray-500">
                {format(new Date(entry.createdAt), 'MMM d, yyyy h:mm a')}
              </span>
            </div>
            
            {entry.note && (
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                {entry.note}
              </p>
            )}
            
            <div className="flex items-center text-xs text-gray-500 mt-1">
              <User className="w-3 h-3 mr-1" />
              <span>HR Team</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Timeline;






