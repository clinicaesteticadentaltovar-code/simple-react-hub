import { useEffect, useState } from 'react';

interface UseDhtmlxGanttReturn {
  isLoaded: boolean;
  error: string | null;
}

export function useDhtmlxGantt(): UseDhtmlxGanttReturn {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check if DHTMLX Gantt is already loaded
    if (window.gantt) {
      setIsLoaded(true);
      return;
    }

    let cssLink: HTMLLinkElement | null = null;
    let script: HTMLScriptElement | null = null;

    const loadGantt = () => {
      // Load CSS
      cssLink = document.createElement('link');
      cssLink.rel = 'stylesheet';
      cssLink.href = 'https://cdn.dhtmlx.com/gantt/edge/dhtmlxgantt.css';
      cssLink.onload = () => {
        // Load JS after CSS is loaded
        script = document.createElement('script');
        script.src = 'https://cdn.dhtmlx.com/gantt/edge/dhtmlxgantt.js';
        script.onload = () => {
          setIsLoaded(true);
        };
        script.onerror = () => {
          setError('Failed to load DHTMLX Gantt JavaScript');
        };
        document.head.appendChild(script);
      };
      cssLink.onerror = () => {
        setError('Failed to load DHTMLX Gantt CSS');
      };
      document.head.appendChild(cssLink);
    };

    loadGantt();

    // Cleanup function
    return () => {
      if (cssLink && cssLink.parentNode) {
        cssLink.parentNode.removeChild(cssLink);
      }
      if (script && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, []);

  return { isLoaded, error };
}

// Extend window interface for TypeScript
declare global {
  interface Window {
    gantt: any;
  }
}