import { useCallback, useEffect, useRef, useState } from 'react';
import { getEventClass } from './CalendarUtils';
import { loadCalendarData, upcomingCalendarEvents } from './maintenanceEvents.mjs';

export default function useCalendarData(pb) {
  const [data,setData] = useState({ events:[],boardEvents:[],jobs:[],vehicles:[],workOrders:[] }), [error,setError] = useState('');
  const [loading,setLoading] = useState(true), [refreshing,setRefreshing] = useState(false), [updatedAt,setUpdatedAt] = useState(null);
  const sequence = useRef(0), mounted = useRef(false);
  const fetchEvents = useCallback(async () => {
    const current = ++sequence.current;
    if (mounted.current) setRefreshing(true);
    try { const rows = await loadCalendarData(pb,getEventClass); if (mounted.current && current === sequence.current) { setData(rows); setError(''); setUpdatedAt(new Date()); } }
    catch (e) { if (mounted.current && current === sequence.current) setError(e.message); }
    finally { if (mounted.current && current === sequence.current) { setLoading(false); setRefreshing(false); } }
  },[pb]);
  useEffect(() => {
    mounted.current = true; fetchEvents();
    const refresh = () => { if (!document.hidden) fetchEvents(); };
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    const interval = setInterval(refresh,60000);
    return () => { mounted.current = false; sequence.current++; clearInterval(interval); window.removeEventListener('focus',refresh); document.removeEventListener('visibilitychange',refresh); };
  },[fetchEvents]);
  return { ...data,error,setError,fetchEvents,loading,refreshing,updatedAt,upcomingEvents:upcomingCalendarEvents(data.events) };
}
