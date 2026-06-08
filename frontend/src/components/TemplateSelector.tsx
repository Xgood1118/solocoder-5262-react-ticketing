import { useState, useRef, useEffect } from 'react';
import { useTemplates } from '../api/templates';
import { ChevronDown, FileText } from 'lucide-react';

interface TemplateSelectorProps {
  onSelect: (body: string) => void;
}

export const TemplateSelector = ({ onSelect }: TemplateSelectorProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const { data: templates = [] } = useTemplates();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (body: string) => {
    onSelect(body);
    setIsOpen(false);
  };

  const categories = [...new Set(templates.map((t) => t.category))];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
      >
        <FileText className="w-4 h-4" />
        回复模板
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-72 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-80 overflow-y-auto">
          {categories.map((category) => (
            <div key={category}>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider bg-gray-50 sticky top-0">
                {category}
              </div>
              {templates
                .filter((t) => t.category === category)
                .map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleSelect(template.body)}
                    className="w-full text-left px-3 py-2.5 hover:bg-blue-50 transition-colors border-b border-gray-50 last:border-b-0"
                  >
                    <div className="font-medium text-sm text-gray-900 mb-1">
                      {template.title}
                    </div>
                    <div className="text-xs text-gray-500 line-clamp-2">
                      {template.body}
                    </div>
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
