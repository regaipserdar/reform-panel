import { combineReducers } from "redux";

import LayoutReducer from "./layouts/reducer";
import CalendarReducer from "./calendar/reducer";
import ChatReducer from "./chat/reducer";
import CryptoReducer from "./crypto/reducer";
import EcommerceReducer from "./ecommerce/reducer";
import ProjectsReducer from "./projects/reducer";
import TasksReducer from "./tasks/reducer";
import TicketsReducer from "./tickets/reducer";
import CrmReducer from "./crm/reducer";
import InvoiceReducer from "./invoice/reducer";
import MailboxReducer from "./mailbox/reducer";
import DashboardAnalyticsReducer from "./dashboardAnalytics/reducer";
import DashboardCRMReducer from "./dashboardCRM/reducer";
import DashboardEcommerceReducer from "./dashboardEcommerce/reducer";
import DashboardCryptoReducer from "./dashboardCrypto/reducer";
import DashboardProjectReducer from "./dashboardProject/reducer";
import DashboardNFTReducer from "./dashboardNFT/reducer";
import TeamReducer from "./team/reducer";
import FileManagerReducer from "./fileManager/reducer";
import TodosReducer from "./todos/reducer";
import JobsReducer from "./jobs/reducer";
import APIKeyReducer from "./apiKey/reducer";
import reformCalendarReducer from "./reform-calendar"; // .js uzantısını kaldırdık

const rootReducer = combineReducers({
    Layout: LayoutReducer,
    Calendar: CalendarReducer,
    Chat: ChatReducer,
    Crypto: CryptoReducer,
    Ecommerce: EcommerceReducer,
    Projects: ProjectsReducer,
    Tasks: TasksReducer,
    Tickets: TicketsReducer,
    Crm: CrmReducer,
    Invoice: InvoiceReducer,
    Mailbox: MailboxReducer,
    DashboardAnalytics: DashboardAnalyticsReducer,
    DashboardCRM: DashboardCRMReducer,
    DashboardEcommerce: DashboardEcommerceReducer,
    DashboardCrypto: DashboardCryptoReducer,
    DashboardProject: DashboardProjectReducer,
    DashboardNFT: DashboardNFTReducer,
    Team: TeamReducer,
    FileManager: FileManagerReducer,
    Todos: TodosReducer,
    Jobs: JobsReducer,
    APIKey: APIKeyReducer,
    ReformCalendar: reformCalendarReducer,
});

export default rootReducer;