package hooks

import (
	"encoding/xml"
	"net/http"
	"strings"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/core"
)

type Currency struct {
	XMLName         xml.Name `xml:"Currency"`
	CrossOrder      string   `xml:"CrossOrder,attr"`
	Kod             string   `xml:"Kod,attr"`
	CurrencyCode    string   `xml:"CurrencyCode,attr"`
	Unit            string   `xml:"Unit"`
	Isim            string   `xml:"Isim"`
	CurrencyName    string   `xml:"CurrencyName"`
	ForexBuying     string   `xml:"ForexBuying"`
	ForexSelling    string   `xml:"ForexSelling"`
	BanknoteBuying  string   `xml:"BanknoteBuying"`
	BanknoteSelling string   `xml:"BanknoteSelling"`
	CrossRateUSD    string   `xml:"CrossRateUSD"`
	CrossRateOther  string   `xml:"CrossRateOther"`
}

type Tarih_Date struct {
	XMLName  xml.Name   `xml:"Tarih_Date"`
	Tarih    string     `xml:"Tarih,attr"`
	Date     string     `xml:"Date,attr"`
	BultenNo string     `xml:"Bulten_No,attr"`
	Kurlar   []Currency `xml:"Currency"`
}

type CurrencyResponse struct {
	Tarih    string `json:"Tarih"`
	Date     string `json:"Date"`
	BultenNo string `json:"BultenNo"`
	Doviz    string `json:"Doviz"`
	Alis     string `json:"Alis"`
	Satis    string `json:"Satis"`
	Kod      string `json:"Kod"`

	// Full data fields
	Unit           string `json:"Unit,omitempty"`
	Isim           string `json:"Isim,omitempty"`
	ForexAlis      string `json:"ForexAlis,omitempty"`
	ForexSatis     string `json:"ForexSatis,omitempty"`
	CrossRateUSD   string `json:"CrossRateUSD,omitempty"`
	CrossRateOther string `json:"CrossRateOther,omitempty"`

	FullData bool `json:"fullData,omitempty"`
}

func RegisterTcmbHooks(app *pocketbase.PocketBase) {
	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		// Tek kur getirme endpoint'i
		se.Router.GET("/api/custom/tcmb/currency/{id}", func(e *core.RequestEvent) error {
			id := strings.ToUpper(e.Request.PathValue("id"))
			full := e.Request.URL.Query().Get("full") == "true"

			// HTTP client oluştur ve TCMB'den veri çek
			client := &http.Client{}
			resp, err := client.Get("https://www.tcmb.gov.tr/kurlar/today.xml")
			if err != nil {
				return e.JSON(http.StatusBadRequest, map[string]interface{}{
					"error": "TCMB verisi alınamadı",
				})
			}
			defer resp.Body.Close()

			var tarihDate Tarih_Date
			if err := xml.NewDecoder(resp.Body).Decode(&tarihDate); err != nil {
				return e.JSON(http.StatusBadRequest, map[string]interface{}{
					"error": "XML parse hatası",
				})
			}

			// Tüm para birimlerini destekle
			var selectedCurrency *Currency
			for _, kur := range tarihDate.Kurlar {
				if kur.Kod == id {
					selectedCurrency = &kur
					break
				}
			}

			if selectedCurrency == nil {
				return e.JSON(http.StatusNotFound, map[string]interface{}{
					"error": "Geçersiz para birimi",
				})
			}

			response := CurrencyResponse{
				Tarih:    tarihDate.Tarih,
				Date:     tarihDate.Date,
				BultenNo: tarihDate.BultenNo,
				Doviz:    selectedCurrency.CurrencyName,
				Alis:     selectedCurrency.BanknoteBuying,
				Satis:    selectedCurrency.BanknoteSelling,
				Kod:      selectedCurrency.Kod,
			}

			// Eğer full parametresi true ise, tüm detayları ekle
			if full {
				response.FullData = true
				response.Unit = selectedCurrency.Unit
				response.Isim = selectedCurrency.Isim
				response.ForexAlis = selectedCurrency.ForexBuying
				response.ForexSatis = selectedCurrency.ForexSelling
				response.CrossRateUSD = selectedCurrency.CrossRateUSD
				response.CrossRateOther = selectedCurrency.CrossRateOther
			}

			return e.JSON(http.StatusOK, response)
		})

		return se.Next()
	})
}
