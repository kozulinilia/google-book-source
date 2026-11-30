const BOOK_ID_ROW = 12;
const STATE_ROW = 14;
const AUTHOR_ROW = 5;
const NAME_ROW = 6;
const YEAR_ROW = 7;
const ANNOTATION_ROW = 8;
const BOX_ROW = 11;
const THEME_ROW = 2;
const LINK_ROW = 10;
const DATE_ROW = 15;
const GLOBAL = {};
const FREE_STATUS = 'free';
const DELETED_STATUS = 'deleted';
const RESERVED_STATUS = 'reserved';
const NEW_ORDER_STATUS = 'new';
const SENT_STATUS = 'sent';
const ORDER_COLUMN_NUMBER = 16;

class BookInst {
    constructor(type, data, id = null) {
        this.status = '';
        switch (type) {
            case rowType:
                this.theme = data[2]
                this.author = data[5]
                this.name = data[6]
                this.year = data[7]
                this.annotation = data[8]
                this.link = data[10]
                this.boxNum = data[11]
                this.id = id ? Number(id) : Number(Number(data[12]))
                this.date = data[15] ?? ''
                this.order = data[16] ?? ''
                break;
            case objType:
                this.theme = data.theme ?? ''
                this.author = data.author ?? ''
                this.name = data.name
                this.year = data.year ?? ''
                this.annotation = data.annotation ?? ''
                this.link = data.link ?? ''
                this.boxNum = data.boxNum
                this.id = id ? Number(id) : Number(Number(data.id))
                this.date = data.date ?? ''
                this.order = data.order ?? ''
                break;
            case rawType:
                this.theme = data[THEME_ROW]
                this.author = data[AUTHOR_ROW]
                this.name = data[NAME_ROW]
                this.year = data[YEAR_ROW]
                this.annotation = data[ANNOTATION_ROW]
                this.link = data[LINK_ROW]
                this.boxNum = data[BOX_ROW]
                this.id = id ? Number(id) : Number(Number(data[BOOK_ID_ROW]))
                this.status = data[STATE_ROW]
                this.date = data[DATE_ROW] ?? ''
                this.order = data[ORDER_COLUMN_NUMBER] ?? ''
                break;
        }
    }

    toRow() {
        return [
            this.theme,
            this.author,
            this.name,
            this.year,
            this.annotation,
            this.link,
            this.boxNum,
            this.id,
            this.date,
            this.order,
        ]
    }

    toObj() {
        return {
            theme: this.theme,
            author: this.author,
            name: this.name,
            year: this.year,
            annotation: this.annotation,
            link: this.link,
            boxNum: this.boxNum,
            id: this.id,
            date: this.date ?? '',
        }
    }
}

function getFilteredData(filterTheme = false, status = FREE_STATUS) {
    loadEnvironment();
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sheet = ss.getSheetByName(GLOBAL.booksSheet);

    const data = sheet.getDataRange().getValues();
    const rawHeader = data.shift();
    const header = convertOutputBookRow(rawHeader);
    if (!header[header.length - 1]) {
        header[header.length - 1] = 'Дата';
    }

    const result = data.filter(row => {
        const matchTheme = filterTheme ? row[THEME_ROW].includes(filterTheme) : true;
        const matchStatus = row[STATE_ROW] === status;

        return matchTheme && matchStatus;
    })
        .sort((a, b) => {
            const emptyA = !a[BOOK_ID_ROW]
            const emptyB = !b[BOOK_ID_ROW]
            if (emptyA && emptyB) return 0
            if (emptyA) return 1
            if (emptyB) return -1
            return bookDateTime(b[BOOK_ID_ROW]) - bookDateTime(a[BOOK_ID_ROW])
        })
        .map(row => convertOutputBookRow(row));

    return {header, rows: result};
}

function getDropdownValues(state) {
    loadEnvironment();
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sheet = ss.getSheetByName(GLOBAL.booksSheet);

    const data = sheet.getDataRange().getValues();
    var themes = new Map();

    data.filter(v => v[STATE_ROW] === state).forEach(item => {
        var subThemes = item[THEME_ROW].split(', ');
        subThemes.forEach(theme => themes.set(theme, 1));
    })
    const valuesTheme = [...new Set(Array.from(themes.keys()))];

    return valuesTheme;
}

function getDropdownValuesByKey(key) {
    loadEnvironment();
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sheet = ss.getSheetByName(GLOBAL.booksSheet);

    const data = sheet.getDataRange().getValues();
    var themes = new Map();

    data.forEach(item => {
        var subThemes = item[key].split(', ');
        subThemes.forEach(theme => themes.set(theme, 1));
    })
    const valuesTheme = [...new Set(Array.from(themes.keys()))];

    return valuesTheme;
}

function convertOutputBookRow(row) {
    return [
        row[THEME_ROW],
        row[AUTHOR_ROW],
        row[NAME_ROW],
        row[YEAR_ROW],
        row[ANNOTATION_ROW],
        row[LINK_ROW],
        row[BOX_ROW],
        row[BOOK_ID_ROW],
        formatBookDate(row[DATE_ROW])
    ]
}

function formatBookDate(value) {
    if (!value) {
        return '';
    }
    if (value instanceof Date) {
        if (isNaN(value.getTime())) {
            return '';
        }
        const day = String(value.getDate()).padStart(2, '0')
        const month = String(value.getMonth() + 1).padStart(2, '0')
        return `${day}.${month}.${value.getFullYear()}`
    }
    const str = String(value)
    if (/^\d{1,2}\.\d{1,2}\.\d{4}/.test(str)) {
        return str.substring(0, 10)
    }
    const parsed = Date.parse(str)
    if (!isNaN(parsed)) {
        const d = new Date(parsed)
        const day = String(d.getDate()).padStart(2, '0')
        const month = String(d.getMonth() + 1).padStart(2, '0')
        return `${day}.${month}.${d.getFullYear()}`
    }
    return str
}

function bookDateTime(value) {
    if (value instanceof Date) {
        return isNaN(value.getTime()) ? 0 : value.getTime()
    }
    if (!value) {
        return 0
    }
    const str = String(value)
    const match = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/)
    if (match) {
        return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])).getTime()
    }
    const parsed = Date.parse(str)
    return isNaN(parsed) ? 0 : parsed
}

function parseDateTimeString(dateTime) {
    const match = String(dateTime).match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/)
    if (!match) {
        return 0;
    }
    const [day, month, year] = dateTime.split('.')
    const date = new Date(year, month, day)
    return date.getTime()
}

function addNewBook(id = null) {
    loadEnvironment();
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sheet = ss.getSheetByName(GLOBAL.booksSheet);
    let newId = 0;
    if (id === null) {
        const data = sheet.getDataRange().getValues();
        newId = 0.0;
        data.forEach(row => {
            if (Number(row[BOOK_ID_ROW])) {
                newId = Math.max(row[BOOK_ID_ROW], newId);
            }
        })
        newId++;
    } else {
        newId = id;
    }
    let row = createBlankRow(Math.ceil(newId));
    sheet.appendRow(row);

    return newId;
}

function saveNewBook(book) {
    book.link = getImageLinkFromFolder(book.id).getUrl();
    book.date = getNowDate()
    let newRow = createRow(book);
    replaceRowById(book.id, newRow);

    return true;
}

function editBook(book) {
    book.date = getNowDate()
    let newRow = createRow(book);
    replaceRowById(book.id, newRow);

    return true;
}

function createBlankRow(id) {
    const row = [];
    for (let i = 0; i < 15; i++) {
        if (Math.ceil(i) === BOOK_ID_ROW) {
            row.push(id)
        } else if (i === STATE_ROW) {
            row.push('free')
        } else {
            row.push('')
        }
    }

    return row;
}

function createRow(param) {
    const row = [];
    for (let i = 0; i < 16; i++) {
        switch (i) {
            case THEME_ROW:
                row.push(param.theme);
                break;
            case BOOK_ID_ROW:
                row.push(param.id);
                break;
            case STATE_ROW:
                row.push('free');
                break;
            case AUTHOR_ROW:
                row.push(param.author);
                break;
            case NAME_ROW:
                row.push(param.name);
                break;
            case YEAR_ROW:
                row.push(param.year);
                break;
            case ANNOTATION_ROW:
                row.push(param.annotation);
                break;
            case BOX_ROW:
                row.push(param.boxNum);
                break;
            case LINK_ROW:
                row.push(param.link);
                break;
            case DATE_ROW:
                row.push(param.date);
                break;
            default:
                row.push('');
        }
    }

    return row;
}

function replaceRowById(id, newRow) {
    loadEnvironment();
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sh = ss.getSheetByName(GLOBAL.booksSheet);

    const data = sh.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
        if (Math.ceil(data[i][BOOK_ID_ROW]) === Math.ceil(id)) {
            sh.getRange(i + 1, 1, 1, newRow.length).setValues([newRow]);
            return;
        }
    }

    throw new Error("Строка с ID не найдена");
}

function changeBoxById(id, boxNum) {
    const date = getNowDate()
    loadEnvironment();

    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sh = ss.getSheetByName(GLOBAL.booksSheet);

    const data = sh.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
        if (Math.ceil(data[i][BOOK_ID_ROW]) === Math.ceil(id)) {
            sh.getRange(i + 1, BOX_ROW + 1).setValue(boxNum);
            sh.getRange(i + 1, DATE_ROW + 1).setValue(date);
            return;
        }
    }

    throw new Error("Строка с ID не найдена");
}

function updateByTextFinder(id) {
    loadEnvironment();
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sh = ss.getSheetByName(GLOBAL.booksSheet);

    const cell = sh
        .getRange('M:M')
        .createTextFinder(id)
        .matchEntireCell(true)
        .findNext();
    if (!cell) {
        return false;
    }
    sh.getRange(cell.getRow(), STATE_ROW + 1).setValue(DELETED_STATUS);
    return true;
}

function deleteRowById(id) {
    id = id.toString()
    updateByTextFinder(id)
    try {
        const file = getImageLinkFromFolder(id);
        moveImageToFolder(GLOBAL.imgTrashDir, file.getId())
    } catch (e) {
    }

    return true;
}

function deleteRowByIds(ids) {
    const failed = []
    ids.forEach(id => {
        const result = deleteRowById(id)
        if (!result) {
            failed.push(id)
        }
    })

    return failed;
}

function moveBooksToBox(ids, boxNum) {
    if (!Number(boxNum)) {
        throw new Error("Номер коробки не верный");
    }
    const failedBooks = []
    ids.forEach(id => {
        try {
            changeBoxById(id, boxNum)
        } catch (error) {
            failedBooks.push(id)
        }
    })
    return failedBooks
}

function removeRowById(id) {
    loadEnvironment();
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sh = ss.getSheetByName(GLOBAL.booksSheet);
    const data = sh.getDataRange().getValues();

    for (let i = 1; i < data.length; i++) {
        if (Math.ceil(data[i][BOOK_ID_ROW]) === Math.ceil(id)) {
            sh.deleteRow(i + 1);
            return;
        }
    }
}

function addNewBookWithImage() {
    loadEnvironment()
    const lastRow = getLastRowInSheet(GLOBAL.tableId)
}

function findOldBooks(timestamp) {
    loadEnvironment()
    const ss = SpreadsheetApp.openById(GLOBAL.tableId);
    const sheet = ss.getSheetByName(GLOBAL.booksSheet);

    const data = sheet.getDataRange().getValues();
    const rawHeader = data.shift();
    const header = convertOutputBookRow(rawHeader);
    if (!header[header.length - 1]) {
        header[header.length - 1] = 'Дата';
    }

    const result = data.filter(row => {
        let date = row[DATE_ROW]
        if (date === '') {
            date = 0
        } else {
            date = (new Date(date)).getTime()
        }
        const matchDate = date < timestamp;
        const matchStatus = row[STATE_ROW] === FREE_STATUS;

        return matchDate && matchStatus;
    })
        .map(row => convertOutputBookRow(row));

    return {header, rows: result};

}