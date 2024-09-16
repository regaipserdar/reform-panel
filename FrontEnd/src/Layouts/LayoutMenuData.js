import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const Navdata = () => {
  const history = useNavigate();
  const [isDashboard, setIsDashboard] = useState(false);
  const [isProducts, setIsProducts] = useState(false);
  const [isInvoices, setIsInvoices] = useState(false);
  const [isCustomers, setIsCustomers] = useState(false);
  const [isSuppliers, setIsSuppliers] = useState(false);

  const [iscurrentState, setIscurrentState] = useState("Dashboard");

  function updateIconSidebar(e) {
    if (e && e.target && e.target.getAttribute("subitems")) {
      const ul = document.getElementById("two-column-menu");
      const iconItems = ul.querySelectorAll(".nav-icon.active");
      let activeIconItems = [...iconItems];
      activeIconItems.forEach((item) => {
        item.classList.remove("active");
        var id = item.getAttribute("subitems");
        if (document.getElementById(id))
          document.getElementById(id).classList.remove("show");
      });
    }
  }

  useEffect(() => {
    document.body.classList.remove("twocolumn-panel");
    if (iscurrentState !== "Dashboard") {
      setIsDashboard(false);
    }
    if (iscurrentState !== "Products") {
      setIsProducts(false);
    }
    if (iscurrentState !== "Invoices") {
      setIsInvoices(false);
    }
    if (iscurrentState !== "Customers") {
      setIsCustomers(false);
    }
    if (iscurrentState !== "Suppliers") {
      setIsSuppliers(false);
    }
  }, [history, iscurrentState]);

  const menuItems = [
    {
      label: "Menu",
      isHeader: true,
    },
    {
      id: "dashboard",
      label: "Dashboard",
      icon: "ri-dashboard-2-line",
      link: "/reform-dashboard",
      stateVariables: isDashboard,
      click: function (e) {
        e.preventDefault();
        setIsDashboard(!isDashboard);
        setIscurrentState("Dashboard");
        updateIconSidebar(e);
      },
    },
    {
      id: "products",
      label: "Products",
      icon: "ri-product-hunt-line",
      link: "/#",
      click: function (e) {
        e.preventDefault();
        setIsProducts(!isProducts);
        setIscurrentState("Products");
        updateIconSidebar(e);
      },
      stateVariables: isProducts,
      subItems: [
        {
          id: "productList",
          label: "Product List",
          link: "/reform-products/list",
          parentId: "products",
        },
        {
          id: "productDetail",
          label: "Product Detail",
          link: "/reform-products/detail",
          parentId: "products",
        },
      ],
    },
    {
      id: "invoices",
      label: "Invoices",
      icon: "ri-file-list-3-line",
      link: "/#",
      click: function (e) {
        e.preventDefault();
        setIsInvoices(!isInvoices);
        setIscurrentState("Invoices");
        updateIconSidebar(e);
      },
      stateVariables: isInvoices,
      subItems: [
        {
          id: "invoiceList",
          label: "Invoice List",
          link: "/apps-invoices-list",
          parentId: "invoices",
        },
        {
          id: "invoiceDetail",
          label: "Invoice Detail",
          link: "/apps-invoices-details",
          parentId: "invoices",
        },
        {
          id: "invoiceCreate",
          label: "Create Invoice",
          link: "/apps-invoices-create",
          parentId: "invoices",
        },
      ],
    },
    {
      id: "calendar",
      label: "Calendar",
      icon: "ri-calendar-2-line",
      link: "/reform-calendar",
    },
    {
      id: "customers",
      label: "Customers",
      icon: "ri-user-2-line",
      link: "/#",
      click: function (e) {
        e.preventDefault();
        setIsCustomers(!isCustomers);
        setIscurrentState("Customers");
        updateIconSidebar(e);
      },
      stateVariables: isCustomers,
      subItems: [
        {
          id: "customerList",
          label: "Customer List",
          link: "/reform-customers/list",
          parentId: "customers",
        },
        {
          id: "customerDetail",
          label: "Customer Detail",
          link: "/reform-customers/detail",
          parentId: "customers",
        },
      ],
    },
    {
      id: "suppliers",
      label: "Suppliers",
      icon: "ri-user-follow-line",
      link: "/#",
      click: function (e) {
        e.preventDefault();
        setIsSuppliers(!isSuppliers);
        setIscurrentState("Suppliers");
        updateIconSidebar(e);
      },
      stateVariables: isSuppliers,
      subItems: [
        {
          id: "supplierList",
          label: "Supplier List",
          link: "/reform-suppliers/list",
          parentId: "suppliers",
        },
        {
          id: "supplierDetail",
          label: "Supplier Detail",
          link: "/reform-suppliers/detail",
          parentId: "suppliers",
        },
      ],
    },
  ];

  return <React.Fragment>{menuItems}</React.Fragment>;
};

export default Navdata;