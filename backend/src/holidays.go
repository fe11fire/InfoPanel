package main

import (
	"io/fs"
	"path"
	"strings"
)

// Descriptions are opaque text: calendar and presentation logic belongs to the client.
type holidayFolder struct {
	Folder      string   `json:"folder"`
	Description string   `json:"description"`
	Images      []string `json:"images"`
	Error       string   `json:"error,omitempty"`
}

func readHolidays(root fs.FS) []holidayFolder {
	result := []holidayFolder{}
	for _, folder := range listFiles(root, ".", true, "") {
		item := holidayFolder{Folder: folder, Images: []string{}}
		data, err := fs.ReadFile(root, folder+"/holiday.json")
		if err != nil {
			item.Error = "cannot read holiday.json"
		} else {
			item.Description = strings.TrimPrefix(string(data), "\ufeff")
		}
		for _, name := range listFiles(root, folder, false, "") {
			switch strings.ToLower(path.Ext(name)) {
			case ".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg", ".bmp", ".avif":
				item.Images = append(item.Images, name)
			}
		}
		result = append(result, item)
	}
	return result
}
