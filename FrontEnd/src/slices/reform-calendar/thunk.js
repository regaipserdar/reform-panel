import { 
  getEventsStart,
  getEventsSuccess,
  getEventsError,
} from "./index";

export const fetchEvents = () => async (dispatch, getState) => {
  try {
    dispatch(getEventsStart());
    const { pb } = getState().Auth;
    const records = await pb.collection('events').getFullList();
    const formattedEvents = records.map(record => ({
      id: record.id,
      title: record.title,
      start: record.start_date,
      end: record.end_date,
      className: getEventClass(record.event_type),
      description: record.description,
      location: record.location,
    }));
    dispatch(getEventsSuccess(formattedEvents));
  } catch (error) {
    dispatch(getEventsError(error.message || "Unknown error occurred"));
  }
};

export const addEvent = (event) => async (dispatch, getState) => {
  try {
    const { pb } = getState().Auth;
    const record = await pb.collection('events').create(event);
    dispatch(addEventSuccess(record));
  } catch (error) {
    console.error("Error adding event:", error);
  }
};

export const updateEventItem = (event) => async (dispatch, getState) => {
  try {
    const { pb } = getState().Auth;
    const record = await pb.collection('events').update(event.id, event);
    dispatch(updateEventSuccess(record));
  } catch (error) {
    console.error("Error updating event:", error);
  }
};

export const deleteEventItem = (eventId) => async (dispatch, getState) => {
  try {
    const { pb } = getState().Auth;
    await pb.collection('events').delete(eventId);
    dispatch(deleteEventSuccess(eventId));
  } catch (error) {
    console.error("Error deleting event:", error);
  }
};

// Helper function to get event class
const getEventClass = (eventType) => {
  switch (eventType) {
    case 'Rapor':
      return 'bg-info-subtle';
    default:
      return 'bg-primary-subtle';
  }
};