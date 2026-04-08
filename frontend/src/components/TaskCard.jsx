import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Trash2 } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDistanceToNow } from 'date-fns';

const TaskCard = ({ task }) => {
  const operationIcons = {
    uppercase: '🔠',
    lowercase: '🔡',
    reverse: '🔄',
    word_count: '🔢'
  };

  return (
    <div className="card group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 flex-1">
          <StatusBadge status={task.status} />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg truncate mb-1 group-hover:text-accent transition-colors">
              {task.title}
            </h3>
            <p className="text-sm text-muted flex items-center gap-1">
              {operationIcons[task.operation]}
              {task.operation.replace('_', ' ')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 ml-4 flex-shrink-0">
          <span className="text-xs text-muted">
            {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
          </span>
          <Link 
            to={`/tasks/${task._id}`}
            className="p-2 text-slate-400 hover:text-accent transition-colors"
            title="View details"
          >
            <Clock size={16} />
          </Link>
        </div>
      </div>
      
      {task.status === 'success' && task.result && (
        <div className="mb-4 p-3 bg-slate-900/50 rounded-lg">
          <pre className="code-font text-sm text-accent overflow-auto max-h-20">
            {typeof task.result === 'object' 
              ? JSON.stringify(task.result, null, 2) 
              : String(task.result).slice(0, 200) + '...'
            }
          </pre>
        </div>
      )}
      
      <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-800">
        <Link to={`/tasks/${task._id}`} className="btn btn-secondary text-sm">
          Details
        </Link>
      </div>
    </div>
  );
};

export default TaskCard;

