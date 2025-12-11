/**
 * Utility Functions
 */

const Utils = {
    /**
     * Format number with specified decimal places
     */
    formatNumber(num, decimals = 4) {
        if (typeof num !== 'number' || isNaN(num)) return 'N/A';
        return num.toFixed(decimals);
    },

    /**
     * Format number with color class based on sign
     */
    formatNumberWithColor(num, decimals = 4) {
        const formatted = this.formatNumber(num, decimals);
        const colorClass = num > 0 ? 'positive' : num < 0 ? 'negative' : '';
        return `<span class="${colorClass}">${formatted}</span>`;
    },

    /**
     * Create HTML table from 2D array
     */
    createTable(data, headers = null, options = {}) {
        const { 
            numeric = false, 
            rowHeaders = null,
            colorize = false,
            decimals = 4
        } = options;

        let html = '<div class="table-container"><table class="matrix-table">';
        
        // Headers
        if (headers) {
            html += '<thead><tr>';
            if (rowHeaders) html += '<th></th>';
            headers.forEach(h => html += `<th>${h}</th>`);
            html += '</tr></thead>';
        }
        
        // Body
        html += '<tbody>';
        data.forEach((row, i) => {
            html += '<tr>';
            if (rowHeaders) html += `<th>${rowHeaders[i]}</th>`;
            row.forEach(cell => {
                if (numeric && typeof cell === 'number') {
                    const formatted = colorize ? 
                        this.formatNumberWithColor(cell, decimals) : 
                        this.formatNumber(cell, decimals);
                    html += `<td class="numeric-cell">${formatted}</td>`;
                } else {
                    html += `<td>${cell}</td>`;
                }
            });
            html += '</tr>';
        });
        html += '</tbody></table></div>';
        
        return html;
    },

    /**
     * Create stats grid
     */
    createStatsGrid(stats) {
        let html = '<div class="stats-grid">';
        for (const [label, value] of Object.entries(stats)) {
            html += `
                <div class="stat-card">
                    <div class="label">${label}</div>
                    <div class="value">${typeof value === 'number' ? this.formatNumber(value) : value}</div>
                </div>
            `;
        }
        html += '</div>';
        return html;
    },

    /**
     * Download file
     */
    downloadFile(content, filename, mimeType = 'text/csv') {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    /**
     * Convert array to CSV string
     */
    arrayToCSV(data, headers = null) {
        let csv = '';
        if (headers) {
            csv += headers.join(',') + '\n';
        }
        data.forEach(row => {
            csv += row.map(cell => {
                if (typeof cell === 'string' && cell.includes(',')) {
                    return `"${cell}"`;
                }
                return cell;
            }).join(',') + '\n';
        });
        return csv;
    },

    /**
     * Transpose matrix
     */
    transpose(matrix) {
        return matrix[0].map((_, colIndex) => matrix.map(row => row[colIndex]));
    },

    /**
     * Calculate mean of array
     */
    mean(arr) {
        return arr.reduce((a, b) => a + b, 0) / arr.length;
    },

    /**
     * Calculate standard deviation
     */
    std(arr, population = false) {
        const n = arr.length;
        const mean = this.mean(arr);
        const squaredDiffs = arr.map(x => Math.pow(x - mean, 2));
        const variance = squaredDiffs.reduce((a, b) => a + b, 0) / (population ? n : n - 1);
        return Math.sqrt(variance);
    },

    /**
     * Calculate min of array
     */
    min(arr) {
        return Math.min(...arr);
    },

    /**
     * Calculate max of array
     */
    max(arr) {
        return Math.max(...arr);
    },

    /**
     * Calculate median
     */
    median(arr) {
        const sorted = [...arr].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    },

    /**
     * Check if value is numeric
     */
    isNumeric(value) {
        if (value === null || value === undefined || value === '') return false;
        return !isNaN(parseFloat(value)) && isFinite(value);
    },

    /**
     * Detect column type
     */
    detectColumnType(values) {
        const numericCount = values.filter(v => this.isNumeric(v)).length;
        const ratio = numericCount / values.length;
        return ratio > 0.8 ? 'numeric' : 'categorical';
    },

    /**
     * Generate color scale for heatmap
     */
    getHeatmapColor(value, min, max) {
        const normalized = (value - min) / (max - min);
        if (normalized < 0.2) return 'heat-low';
        if (normalized < 0.4) return 'heat-medium-low';
        if (normalized < 0.6) return 'heat-medium';
        if (normalized < 0.8) return 'heat-medium-high';
        return 'heat-high';
    },

    /**
     * Debounce function
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    /**
     * Show loading spinner
     */
    showLoading(elementId) {
        document.getElementById(elementId).innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
            </div>
        `;
    },

    /**
     * Scroll to element
     */
    scrollToElement(elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }
};
