import React from "react";
import { NavLink } from "react-router-dom";

/**
 * ProductId Bileşeni
 * Ürün ID'sini formatlayıp link olarak render eder.
 */
const ProductId = (cell) => {
  return (
    <NavLink to="#" className="text-body fw-bold">
      #{cell.getValue()}
    </NavLink>
  );
};

/**
 * ProductName Bileşeni
 * Ürün adını render eder.
 */
const ProductName = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * ProductCode Bileşeni
 * Ürün kodunu render eder.
 */
const ProductCode = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * StockQuantity Bileşeni
 * Stok miktarını render eder.
 */
const StockQuantity = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * KdvVatRate Bileşeni
 * KDV oranını render eder.
 */
const KdvVatRate = (cell) => {
  return <React.Fragment>{cell.getValue()}%</React.Fragment>;
};

/**
 * Currency Bileşeni
 * Para birimini render eder.
 */
const Currency = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * Price Bileşeni
 * Fiyatı formatlar ve render eder.
 */
const Price = (cell) => {
  return <React.Fragment>{cell.getValue().toFixed(2)}</React.Fragment>;
};

/**
 * Picture Bileşeni
 * Ürün resmini render eder.
 */
const Picture = (cell) => {
  return <img src={cell.getValue()} alt="Product" className="avatar-sm" />;
};

/**
 * Description Bileşeni
 * Ürün açıklamasını render eder.
 */
const Description = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * Supplier Bileşeni
 * Tedarikçi bilgisini render eder.
 */
const Supplier = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

export {
  ProductId,
  ProductName,
  ProductCode,
  StockQuantity,
  KdvVatRate,
  Currency,
  Price,
  Picture,
  Description,
  Supplier
};