import React from "react";
import { Button } from "reactstrap";
import { generateInvoiceNumber } from "./versionHandler";

const SaveHandler = ({
    pb,
    currentRates,
    blocked,
    title,
    customerInfo,
    selectedProducts,
    selectedNotes,
    selectedContacts,
    currentInvoice,
    isSaving,
    totals,
    setIsSaving,
    setRateUpdateStatus,
    setCurrentInvoice,
    onSaveSuccess,
    displayCurrency,
    displayTotal,
    dueDate,
    validUntil,
    invoiceDate,
}) => {
    const handleSave = async () => {
        if (isSaving || blocked) return;
        setIsSaving(true);
        try {
            // Validation checks
            if (!title.trim()) throw new Error("Teklif başlığı gereklidir");
            if (!customerInfo?.id) throw new Error("Müşteri seçimi yapılmalıdır");
            if (!selectedProducts.length)
                throw new Error("En az bir ürün eklenmelidir");

            // Save the bulletin actually used to calculate the displayed totals.
            const parsedTotals = JSON.stringify(totals);
            const parsedTRY = Number(totals.TRY);
            if (!Number.isFinite(parsedTRY)) throw new Error('TL toplamı hesaplanamadı.');

            const invoiceData = {
                title: title.trim(),
                invoice_number: currentInvoice?.invoice_number || generateInvoiceNumber(),
                customer: customerInfo.id,
                selected_contacts: customerInfo.selectedContacts?.map((contact) => contact.id) || [],
                due_date: dueDate || null,
                valid_until: validUntil || null,
                invoice_date: invoiceDate || new Date().toISOString().split('T')[0],
                products: JSON.stringify(selectedProducts),
                notes: JSON.stringify(selectedNotes || []),
                currency: displayCurrency,
                total_amount: parsedTotals, // Number() kaldırıldı, JSON string olarak bırakıldı
                amount_try: parsedTRY, // amount_try sayı olarak gönderilmeli
                status: "Taslak",
                payment_status: "Beklemede",
                customer_additional_notes: customerInfo?.additionalNotes || "",
                show_customer_additional_notes: customerInfo?.showAdditionalNotes || false,
                version: currentInvoice?.version || 1,
                version_history: currentInvoice?.version_history || "[]",
                original_invoice: currentInvoice?.original_invoice || null,
                exchange_rate_bulletin_no: currentRates.bulletinNo,
                exchange_rate_date: currentRates.date,
                contacts_info: JSON.stringify(
                    customerInfo.selectedContacts?.map((contact) => ({
                        id: contact.id,
                        name: contact.name,
                        title: contact.title,
                        email: contact.email,
                        phone: contact.phone,
                    })) || []
                ),
            };

            // Save to database
            const record = currentInvoice?.id
            ? await pb.collection("invoices").update(currentInvoice.id, invoiceData)
            : await pb.collection("invoices").create(invoiceData);

            setCurrentInvoice(record);
            setRateUpdateStatus({
                type: "success",
                message: "Teklif başarıyla kaydedildi",
            });

            if (onSaveSuccess) {
                onSaveSuccess(record);
            }

            return record;
        } catch (error) {
            console.error("Save Error:", error);
            setRateUpdateStatus({
                type: "error",
                message: error.message || "Kayıt sırasında hata oluştu",
            });

        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Button
            type="button"
            color="primary"
            onClick={handleSave}
            disabled={isSaving || blocked}
        >
            {isSaving ? (
                <span>
                    <i className="mdi mdi-loading mdi-spin me-2"></i>
                    Kaydediliyor...
                </span>
            ) : (
                <span>
                    <i className="ri-save-line align-bottom me-1"></i>
                    Kaydet
                </span>
            )}
        </Button>
    );
};

export default SaveHandler;