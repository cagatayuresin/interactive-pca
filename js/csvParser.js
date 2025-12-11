/**
 * CSV Parser Module
 */

const CSVParser = {
    /**
     * Parse CSV string into structured data
     */
    parse(csvString, options = {}) {
        const { 
            delimiter = ',', 
            hasHeader = true 
        } = options;

        // Split into lines and remove empty lines
        const lines = csvString
            .split(/\r?\n/)
            .filter(line => line.trim() !== '');

        if (lines.length === 0) {
            throw new Error('CSV dosyası boş.');
        }

        // Parse each line
        const parsedLines = lines.map(line => this.parseLine(line, delimiter));

        // Extract headers and data
        let headers, data;
        if (hasHeader) {
            headers = parsedLines[0];
            data = parsedLines.slice(1);
        } else {
            headers = parsedLines[0].map((_, i) => `Sütun ${i + 1}`);
            data = parsedLines;
        }

        // Detect column types
        const columnTypes = this.detectColumnTypes(data, headers);

        // Convert numeric values
        const convertedData = data.map(row => 
            row.map((cell, i) => {
                if (columnTypes[headers[i]] === 'numeric') {
                    const num = parseFloat(cell);
                    return isNaN(num) ? null : num;
                }
                return cell;
            })
        );

        return {
            headers,
            data: convertedData,
            columnTypes,
            rowCount: convertedData.length,
            columnCount: headers.length
        };
    },

    /**
     * Parse a single CSV line, handling quoted values
     */
    parseLine(line, delimiter) {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"') {
                if (inQuotes && line[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (char === delimiter && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }

        result.push(current.trim());
        return result;
    },

    /**
     * Detect column types (numeric or categorical)
     */
    detectColumnTypes(data, headers) {
        const types = {};
        
        headers.forEach((header, colIndex) => {
            const values = data.map(row => row[colIndex]).filter(v => v !== '' && v !== null);
            types[header] = Utils.detectColumnType(values);
        });

        return types;
    },

    /**
     * Get numeric columns only
     */
    getNumericData(parsedData, selectedColumns = null) {
        const { headers, data, columnTypes } = parsedData;
        
        // Filter to numeric columns
        const numericHeaders = selectedColumns || 
            headers.filter(h => columnTypes[h] === 'numeric');
        
        if (numericHeaders.length === 0) {
            throw new Error('Sayısal sütun bulunamadı. PCA için en az 2 sayısal sütun gerekli.');
        }

        const indices = numericHeaders.map(h => headers.indexOf(h));
        
        // Extract numeric data
        const numericData = data
            .map(row => indices.map(i => row[i]))
            .filter(row => row.every(cell => cell !== null && !isNaN(cell)));

        return {
            headers: numericHeaders,
            data: numericData
        };
    },

    /**
     * Get preview of data (first n rows)
     */
    getPreview(parsedData, n = 5) {
        return {
            headers: parsedData.headers,
            data: parsedData.data.slice(0, n),
            columnTypes: parsedData.columnTypes
        };
    },

    /**
     * Generate column statistics
     */
    getColumnStats(data, headers) {
        const stats = {};
        
        headers.forEach((header, colIndex) => {
            const values = data.map(row => row[colIndex]).filter(v => v !== null && !isNaN(v));
            
            if (values.length > 0) {
                stats[header] = {
                    count: values.length,
                    mean: Utils.mean(values),
                    std: Utils.std(values),
                    min: Utils.min(values),
                    max: Utils.max(values),
                    median: Utils.median(values),
                    missing: data.length - values.length
                };
            }
        });

        return stats;
    }
};
