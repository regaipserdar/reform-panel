import React from "react";
import { Link } from "react-router-dom";

/**
 * ProductId Bileşeni
 * Ürün ID'sini formatlayıp link olarak render eder.
 */
export const ProductId = (cell) => {
  return (
    <Link to="#" className="text-body fw-bold">
      #{cell.getValue()}
    </Link>
  );
};

/**
 * ProductName Bileşeni
 * Ürün adını render eder.
 */
export const ProductName = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * ProductCode Bileşeni
 * Ürün kodunu render eder.
 */
export const ProductCode = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * StockQuantity Bileşeni
 * Stok miktarını render eder.
 */
export const StockQuantity = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * KdvVatRate Bileşeni
 * KDV oranını render eder.
 */
export const KdvVatRate = (cell) => {
  return <React.Fragment>{cell.getValue()}%</React.Fragment>;
};

/**
 * Currency Bileşeni
 * Para birimini render eder.
 */
export const Currency = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * Price Bileşeni
 * Fiyatı formatlar ve render eder.
 */
export const Price = (cell) => {
  return <React.Fragment>{cell.getValue().toFixed(2)}</React.Fragment>;
};

/**
 * Picture Bileşeni
 * Ürün resmini render eder.
 */
export const Picture = (cell) => {
  return <img src={cell.getValue()} alt="Product" className="avatar-sm" />;
};

/**
 * Description Bileşeni
 * Ürün açıklamasını render eder.
 */
export const Description = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};

/**
 * Supplier Bileşeni
 * Tedarikçi bilgisini render eder.
 */
export const Supplier = (cell) => {
  return <React.Fragment>{cell.getValue()}</React.Fragment>;
};