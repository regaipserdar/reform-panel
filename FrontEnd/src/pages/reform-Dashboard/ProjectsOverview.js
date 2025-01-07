import FeatherIcon from "feather-icons-react";
import React, { useState } from "react";
import { Card, CardBody, CardHeader, Col, Row } from "reactstrap";
import CountUp from "react-countup";

const ProjectsOverview = () => {
  // Fake Data
  const fakeData = [
    { label: "January", value: 50 },
    { label: "February", value: 75 },
    { label: "March", value: 100 },
  ];

  const [chartData, setChartData] = useState(fakeData);
  const [editorContent, setEditorContent] = useState("");

  const onChangeChartPeriod = (pType) => {
    let newData;
    switch (pType) {
      case "month":
        newData = [{ label: "Last Month", value: 60 }];
        break;
      case "halfyear":
        newData = [
          { label: "3 Months Ago", value: 50 },
          { label: "Last Month", value: 60 },
          { label: "This Month", value: 70 },
        ];
        break;
      case "year":
        newData = fakeData;
        break;
      default:
        newData = fakeData;
    }
    setChartData(newData);
  };

  return (
    <React.Fragment>
      <Row>
        <Col xl={12}>
          <Card className="shadow">
            <CardHeader className="border-0 align-items-center d-flex justify-content-between border-primary text-white">
              <h4 className="card-title mb-0 flex-grow-1">Projects Overview</h4>
              <div className="d-flex gap-1">
                <button
                  type="button"
                  className="btn btn-soft-dark btn-sm"
                  onClick={() => onChangeChartPeriod("all")}
                >
                  ALL
                </button>
                <button
                  type="button"
                  className="btn btn-soft-dark btn-sm"
                  onClick={() => onChangeChartPeriod("month")}
                >
                  1M
                </button>
                <button
                  type="button"
                  className="btn btn-soft-dark btn-sm"
                  onClick={() => onChangeChartPeriod("halfyear")}
                >
                  6M
                </button>
                <button
                  type="button"
                  className="btn btn-soft-dark btn-sm"
                  onClick={() => onChangeChartPeriod("year")}
                >
                  1Y
                </button>
              </div>
            </CardHeader>

            <CardBody>
              <Row className="g-4 text-center">
                <Col xs={6} sm={3}>
                  <div className="p-3 border rounded shadow-sm bg-light">
                    <FeatherIcon icon="layers" size={36} className="text-primary mb-2" />
                    <h5 className="mb-1">
                      <CountUp start={0} end={9851} separator={","} duration={4} />
                    </h5>
                    <p className="text-muted mb-0">Number of Projects</p>
                  </div>
                </Col>
                <Col xs={6} sm={3}>
                  <div className="p-3 border rounded shadow-sm bg-light">
                    <FeatherIcon icon="check-circle" size={36} className="text-success mb-2" />
                    <h5 className="mb-1">
                      <CountUp start={0} end={1026} separator={","} duration={4} />
                    </h5>
                    <p className="text-muted mb-0">Active Projects</p>
                  </div>
                </Col>
                <Col xs={6} sm={3}>
                  <div className="p-3 border rounded shadow-sm bg-light">
                    <FeatherIcon icon="dollar-sign" size={36} className="text-warning mb-2" />
                    <h5 className="mb-1">
                      $<CountUp start={0} end={228.89} decimals={2} duration={4} />
                      k
                    </h5>
                    <p className="text-muted mb-0">Revenue</p>
                  </div>
                </Col>
                <Col xs={6} sm={3}>
                  <div className="p-3 border rounded shadow-sm bg-light">
                    <FeatherIcon icon="clock" size={36} className="text-danger mb-2" />
                    <h5 className="mb-1">
                      <CountUp start={0} end={10589} separator={","} duration={4} />
                      h
                    </h5>
                    <p className="text-muted mb-0">Working Hours</p>
                  </div>
                </Col>
              </Row>

              <div className="mt-4">
                <h5 className="mb-3">Editor</h5>
                <textarea
                  value={editorContent}
                  onChange={(e) => setEditorContent(e.target.value)}
                  rows="5"
                  className="form-control shadow"
                  placeholder="Write your notes here..."
                />
              </div>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </React.Fragment>
  );
};

export default ProjectsOverview;
