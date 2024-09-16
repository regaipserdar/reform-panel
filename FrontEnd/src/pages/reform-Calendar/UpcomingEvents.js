import React from "react";
import { Card, CardBody } from "reactstrap";
import PropTypes from "prop-types";
import SimpleBar from "simplebar-react";

// ReformUpcomingEvents component
function ReformUpcomingEvents({ event }) {
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "numeric",
      hour12: true,
    });
  };

  const startDate = formatDate(event.start);
  const endDate = event.end ? formatDate(event.end) : null;
  const startTime = formatTime(event.start);
  const endTime = event.end ? formatTime(event.end) : null;

  const dateString = endDate && endDate !== startDate ? `${startDate} to ${endDate}` : startDate;
  const timeString = endTime && endTime !== startTime ? `${startTime} to ${endTime}` : startTime;

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex mb-3">
          <div className="flex-grow-1">
            <i className={`mdi mdi-checkbox-blank-circle me-2 text-${event.className.split('-')[1]}`}></i>
            <span className="fw-medium">{dateString}</span>
          </div>
          <div className="flex-shrink-0">
            <small className="badge bg-primary-subtle text-primary ms-auto">
              {timeString}
            </small>
          </div>
        </div>
        <h6 className="card-title fs-16">{event.title}</h6>
        <p className="text-muted text-truncate-two-lines mb-0">
          {event.description || "No description available"}
        </p>
      </CardBody>
    </Card>
  );
}

ReformUpcomingEvents.propTypes = {
  event: PropTypes.shape({
    start: PropTypes.string.isRequired,
    end: PropTypes.string,
    title: PropTypes.string.isRequired,
    description: PropTypes.string,
    className: PropTypes.string.isRequired,
  }).isRequired,
};

// UpcomingEvents component
const UpcomingEvents = ({ events }) => {
  return (
    <Card>
      <CardBody>
        <h5 className="mb-1">Upcoming Events</h5>
        <p className="text-muted">Don't miss scheduled events</p>
        <SimpleBar style={{ maxHeight: "400px" }}>
          {events && events.length > 0 ? (
            events.map((event, index) => (
              <ReformUpcomingEvents key={index} event={event} />
            ))
          ) : (
            <p>No upcoming events</p>
          )}
        </SimpleBar>
      </CardBody>
    </Card>
  );
};

UpcomingEvents.propTypes = {
  events: PropTypes.arrayOf(
    PropTypes.shape({
      start: PropTypes.string.isRequired,
      end: PropTypes.string,
      title: PropTypes.string.isRequired,
      description: PropTypes.string,
      className: PropTypes.string.isRequired,
    })
  ).isRequired,
};

export default UpcomingEvents;
