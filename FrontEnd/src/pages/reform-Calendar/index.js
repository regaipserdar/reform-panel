import React from 'react';
import { Container } from 'reactstrap';
import BreadCrumb from '../../Components/Common/BreadCrumb';
import ReformCalendar from './ReformCalendar';

const ReformCalendarPage = () => {
  document.title="Calendar | Reform Panel";
  return (
    <React.Fragment>
      <div className="page-content">
        <Container fluid>
          <BreadCrumb title="Calendar" pageTitle="Apps" />
          <ReformCalendar />
        </Container>
      </div>
    </React.Fragment>
  );
};

export default ReformCalendarPage;