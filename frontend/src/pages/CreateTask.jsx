import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const CreateTask = () => {
  const [formData, setFormData] = useState({
    title: '',
    input: '',
    operation: 'uppercase'
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const operations = [
    { id: 'uppercase', label: 'Uppercase', desc: 'Convert text to UPPERCASE', icon: '🔠' },
    { id: 'lowercase', label: 'Lowercase', desc: 'Convert text to lowercase', icon: '🔡' },
    { id: 'reverse', label: 'Reverse', desc: 'Reverse entire string', icon: '🔄' },
    { id: 'word_count', label: 'Word Count', desc: 'Count words, chars, sentences', icon: '🔢' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/tasks', formData);
      toast.success('Task created and queued!');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-2">Create New Task</h1>
      <p className="text-muted mb-8">Submit text for AI processing</p>

      <form onSubmit={handleSubmit} className="card max-w-2xl">
        <div className="form-group">
          <label htmlFor="title">Task Title</label>
          <input
            id="title"
            className="form-input"
            placeholder="e.g. Convert product description to uppercase"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="input">Input Text</label>
          <textarea
            id="input"
            className="form-input textarea-input"
            placeholder="Enter the text to process..."
            value={formData.input}
            onChange={(e) => setFormData({ ...formData, input: e.target.value })}
            required
            rows="8"
          />
        </div>

        <div className="form-group">
          <label>Operation</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            {operations.map((op) => (
              <label key={op.id} className={`operation-card cursor-pointer p-6 rounded-xl border-2 transition-all ${formData.operation === op.id ? 'selected ring-2 ring-accent ring-opacity-50' : ''}`}>
                <input
                  type="radio"
                  name="operation"
                  value={op.id}
                  checked={formData.operation === op.id}
                  onChange={() => setFormData({ ...formData, operation: op.id })}
                  className="sr-only"
                />
                <div className="text-3xl mb-3">{op.icon}</div>
                <div className="font-semibold text-lg mb-1">{op.label}</div>
                <div className="text-muted text-sm">{op.desc}</div>
              </label>
            ))}
          </div>
        </div>

        <div className="flex gap-4 pt-4 border-t border-slate-800">
          <button type="submit" disabled={loading} className="flex-1 btn btn-primary">
            {loading ? (
              <>
                <div className="spinner w-5 h-5 border-white/30 border-t-white mr-2"></div>
                Creating Task...
              </>
            ) : (
              <>
                <Send size={20} className="mr-2" />
                Run Task
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateTask;

