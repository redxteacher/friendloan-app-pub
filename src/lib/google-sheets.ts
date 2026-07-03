import { google } from "googleapis";

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "";
const SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "";
const SERVICE_ACCOUNT_KEY = process.env.GOOGLE_SERVICE_ACCOUNT_KEY || "";

function getAuthClient() {
  return new google.auth.JWT({
    email: SERVICE_ACCOUNT_EMAIL,
    key: SERVICE_ACCOUNT_KEY.replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

const sheets = google.sheets({ version: "v4" });

export async function getSheetData(sheetName: string): Promise<string[][]> {
  const auth = getAuthClient();
  const response = await sheets.spreadsheets.values.get({
    auth,
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A:Z`,
  });
  return response.data.values || [];
}

export async function appendRow(
  sheetName: string,
  values: (string | number | boolean | null)[]
): Promise<void> {
  const auth = getAuthClient();
  await sheets.spreadsheets.values.append({
    auth,
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A:Z`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [values] },
  });
}

export async function updateRow(
  sheetName: string,
  rowIndex: number,
  values: (string | number | boolean | null)[]
): Promise<void> {
  const auth = getAuthClient();
  const range = `${sheetName}!A${rowIndex}:Z${rowIndex}`;
  await sheets.spreadsheets.values.update({
    auth,
    spreadsheetId: SPREADSHEET_ID,
    range,
    valueInputOption: "USER_ENTERED",
    requestBody: { values: [values] },
  });
}

/** Look up the numeric sheet ID for a given sheet name. */
async function getSheetId(sheetName: string): Promise<number> {
  const auth = getAuthClient();
  const res = await sheets.spreadsheets.get({
    auth,
    spreadsheetId: SPREADSHEET_ID,
    fields: "sheets.properties",
  });
  const sheet = res.data.sheets?.find(
    (s) => s.properties?.title === sheetName
  );
  const id = sheet?.properties?.sheetId;
  if (id === undefined || id === null) {
    throw new Error(`Sheet "${sheetName}" not found in spreadsheet`);
  }
  return id;
}

export async function deleteRow(
  sheetName: string,
  rowIndex: number
): Promise<void> {
  const auth = getAuthClient();
  const sheetId = await getSheetId(sheetName);

  // Use batchUpdate to actually delete the row (shift rows up), not just clear it
  await sheets.spreadsheets.batchUpdate({
    auth,
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId,
              dimension: "ROWS",
              startIndex: rowIndex - 1, // 0-based
              endIndex: rowIndex,       // exclusive end
            },
          },
        },
      ],
    },
  });
}

export async function getSheetAll(
  sheetName: string
): Promise<{ data: string[][]; rows: number }> {
  const data = await getSheetData(sheetName);
  return { data, rows: data.length };
}