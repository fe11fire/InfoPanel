package main

import (
	"encoding/json"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
	"testing/fstest"
)

func TestHolidaysAPIUpdatesFiles(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "config.json"), []byte(`{"path_holidays":"holidays"}`), 0644); err != nil {
		t.Fatal(err)
	}
	folder := filepath.Join(dir, "holidays", "Any folder")
	if err := os.MkdirAll(folder, 0755); err != nil {
		t.Fatal(err)
	}
	b := backend{dir: dir}
	for _, description := range []string{`{"title":"first"}`, `{"title":"edited"}`} {
		if err := os.WriteFile(filepath.Join(folder, "holiday.json"), []byte(description), 0644); err != nil {
			t.Fatal(err)
		}
		resp := httptest.NewRecorder()
		b.ServeHTTP(resp, httptest.NewRequest("GET", "/holidays", nil))
		var payload struct {
			Result []holidayFolder `json:"result"`
		}
		if resp.Code != 200 || json.Unmarshal(resp.Body.Bytes(), &payload) != nil || len(payload.Result) != 1 || payload.Result[0].Description != description {
			t.Fatalf("unexpected response %d %s", resp.Code, resp.Body.String())
		}
	}
}

func TestReadHolidaysOpaqueDescriptionsAndImages(t *testing.T) {
	root := fstest.MapFS{
		"Any name/holiday.json": {Data: []byte("{broken JSON is still delivered")},
		"Any name/a.JPG":        {Data: []byte("image")},
		"Any name/b.svg":        {Data: []byte("image")},
		"Any name/title.txt":    {Data: []byte("ignored")},
		"Any name/nested/c.png": {Data: []byte("ignored")},
		"Missing/a.png":         {Data: []byte("image")},
	}
	items := readHolidays(root)
	if len(items) != 2 || items[0].Folder != "Any name" || len(items[0].Images) != 2 || items[0].Description != "{broken JSON is still delivered" {
		t.Fatalf("unexpected result: %#v", items)
	}
	if items[1].Error == "" {
		t.Fatal("missing description must be diagnosed")
	}
}
