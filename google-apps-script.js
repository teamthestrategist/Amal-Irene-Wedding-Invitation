/**
 * ============================================================================
 * GOOGLE APPS SCRIPT FOR LINTO & FEMI WEDDING INVITATION
 * ============================================================================
 * 
 * Features:
 * 1. Google Sheets Wishes Sync:
 *    - doPost(e): Appends incoming blessings/wishes directly to Google Sheet.
 *    - doGet(e?action=wishes): Returns all approved/active blessings as JSON with CORS.
 * 
 * 2. Google Drive Album Sync (With Automatic Subfolder Discovery):
 *    - Automatically discovers subfolders inside the Main Celebration Folder
 *      (e.g., "Engagement", "Betrothal", "Save the Date", "Holy Matrimony", etc.).
 *    - doGet(e?action=album&album=engagement): Returns photos from that specific subfolder.
 *    - doGet(e?action=album&album=all): Returns all photos from root + all subfolders.
 *    - doGet(e?action=albums): Returns summary of all subfolders with photo counts & cover previews.
 * 
 * ----------------------------------------------------------------------------
 * HOW TO UPDATE / DEPLOY IN 2 MINUTES:
 * 1. Open your Google Sheet -> Click "Extensions" -> "Apps Script" (or go to script.google.com).
 * 2. Replace ALL code in the editor with this updated file.
 * 3. Click "Deploy" (top right) -> "Manage deployments".
 * 4. Click the pencil (Edit) icon next to your active deployment.
 * 5. Under "Version", select "New version".
 * 6. Click "Deploy".
 * ============================================================================
 */

// Configuration
const SPREADSHEET_ID = '19TFYKdVRnqmQjT_R7n5rOukO1MdpIDj3mjsM3Plu0O0'; // Linto & Femi Google Sheet
const DRIVE_FOLDER_ID = '1jchGI4-6ybS0-vmh8HYU9cSWWV3BpJvU'; // Celebration Album Parent Google Drive Folder
const SHEET_NAME = 'Sheet1'; // Default Sheet Tab Name

// Album Key Aliases for smart subfolder matching (matching the 4 Google Drive folders)
const ALBUM_ALIASES = {
  'save_the_date':  ['savethedate', 'announcement', 'countdown'],
  'betrothal':      ['betrothal', 'manasamatham', 'sacredpromise', 'promise', 'gathering'],
  'engagement':     ['engagement', 'ringexchange', 'ring', 'ceremony'],
  'wedding':        ['wedding', 'holymatrimony', 'matrimony', 'marriage', 'church', 'reception']
};

// Direct folder IDs for the 4 separated celebration folders in Google Drive
const ALBUM_FOLDER_IDS = {
  'save_the_date': '1mKY8tjwwi21QWsKi_I5Oef0RyVxJiFpq',
  'betrothal':     '1OHIJhWuivdXyHieO6rAPzlOeQDA1vC3d',
  'engagement':    '19kTGahQbbYUhgXjpgMC8Aqi24Qp508or',
  'wedding':       '1yoMxW2mhMZ3DRVMPbzwR1wG_FloOF_ml'
};

/**
 * Handle GET Requests (Fetch Wishes or Album Images)
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'wishes';

    if (action === 'album') {
      const albumKey = (e && e.parameter && e.parameter.album) || '';
      const folderId = (e && e.parameter && e.parameter.folderId) || '';
      const subfolder = (e && e.parameter && e.parameter.subfolder) || '';
      return getAlbumImages(folderId, albumKey || subfolder);
    } else if (action === 'albums' || action === 'subfolders') {
      return getAllAlbumsSummary();
    } else {
      return getWishes();
    }
  } catch (err) {
    return createJsonResponse({ status: 'error', message: err.toString() });
  }
}

/**
 * Handle POST Requests (Submit New Wish to Google Sheet)
 */
function doPost(e) {
  try {
    let data;
    if (e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (_) {
        data = e.parameter;
      }
    } else {
      data = e.parameter || {};
    }

    const name = (data.name || 'Well-Wisher').trim();
    const message = (data.message || '').trim();
    const category = (data.category || 'Blessing').trim();
    const showName = data.showName !== false && data.showName !== 'No' ? 'Yes' : 'No';
    const timestamp = data.timestamp || new Date().toLocaleString();

    if (!message) {
      return createJsonResponse({ status: 'error', message: 'Message is required' });
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];

    // Check if headers exist
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Your Name', 'Your Blessings & Message', 'Category', 'Show Name', 'Timestamp']);
      sheet.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#173F2B').setFontColor('#FFFFFF');
    }

    // Append wish row
    sheet.appendRow([name, message, category, showName, timestamp]);

    return createJsonResponse({
      status: 'success',
      message: 'Blessing recorded successfully!',
      data: { name, message, category, showName, timestamp }
    });

  } catch (err) {
    return createJsonResponse({ status: 'error', message: err.toString() });
  }
}

/**
 * Fetch all wishes from Google Sheet
 */
function getWishes() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
  const rows = sheet.getDataRange().getValues();

  if (rows.length <= 1) {
    return createJsonResponse({ status: 'success', wishes: [] });
  }

  const wishes = [];
  // Skip header row
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const name = row[0] ? String(row[0]).trim() : 'Well-Wisher';
    const message = row[1] ? String(row[1]).trim() : '';
    const category = row[2] ? String(row[2]).trim() : 'Blessing';
    const showName = row[3] !== 'No';
    const timestamp = row[4] ? String(row[4]).trim() : '';

    if (message) {
      wishes.push({
        id: 'wish-' + i,
        name: showName ? name : 'A Well-Wisher',
        message: message,
        category: category,
        showName: showName,
        timestamp: timestamp
      });
    }
  }

  // Reverse so newest wishes appear first
  wishes.reverse();

  return createJsonResponse({ status: 'success', total: wishes.length, wishes: wishes });
}

/**
 * Clean and normalize a string for fuzzy comparison
 */
function normalizeKey(str) {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Extract image files from a given Drive folder (and nested folders)
 */
function getImagesFromFolder(folder, defaultFolderTitle, limit) {
  const maxLimit = limit || 200;
  const images = [];
  const files = folder.getFiles();
  const folderTitle = defaultFolderTitle || folder.getName();
  const folderId = folder.getId();

  while (files.hasNext() && images.length < maxLimit) {
    const file = files.next();
    const mimeType = file.getMimeType();
    const fileName = file.getName();
    const isImage = (mimeType && mimeType.indexOf('image/') !== -1) || 
                    /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(fileName);

    if (isImage) {
      const fileId = file.getId();
      const cleanName = fileName.replace(/\.[^/.]+$/, ""); // Strip file extension

      // Ensure anyone with link can view (prevents 403 on newly uploaded photos)
      try {
        if (file.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        }
      } catch (_) {}

      images.push({
        id: fileId,
        name: cleanName || folderTitle + ' — Celebration Moment',
        folderName: folderTitle,
        folderId: folderId,
        thumbnailUrl: 'https://lh3.googleusercontent.com/d/' + fileId + '=w800',
        fullUrl: 'https://lh3.googleusercontent.com/d/' + fileId + '=w1600',
        downloadUrl: 'https://drive.google.com/uc?export=download&id=' + fileId,
        dateCreated: file.getDateCreated()
      });
    }
  }

  // Also check 1 level of sub-folders inside if photos are nested
  try {
    const nested = folder.getFolders();
    while (nested.hasNext() && images.length < maxLimit) {
      const nFolder = nested.next();
      const nestedFiles = nFolder.getFiles();
      while (nestedFiles.hasNext() && images.length < maxLimit) {
        const file = nestedFiles.next();
        const mimeType = file.getMimeType();
        const fileName = file.getName();
        if ((mimeType && mimeType.indexOf('image/') !== -1) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(fileName)) {
          const fileId = file.getId();
          const cleanName = fileName.replace(/\.[^/.]+$/, "");
          try {
            if (file.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) {
              file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
            }
          } catch (_) {}
          images.push({
            id: fileId,
            name: cleanName || folderTitle + ' — Celebration Moment',
            folderName: folderTitle,
            folderId: folderId,
            thumbnailUrl: 'https://lh3.googleusercontent.com/d/' + fileId + '=w800',
            fullUrl: 'https://lh3.googleusercontent.com/d/' + fileId + '=w1600',
            downloadUrl: 'https://drive.google.com/uc?export=download&id=' + fileId,
            dateCreated: file.getDateCreated()
          });
        }
      }
    }
  } catch (_) {}

  return images;
}

/**
 * Match a subfolder inside parentFolder using name, key, or aliases
 */
function findSubfolder(parentFolder, searchKey) {
  if (!searchKey || searchKey === 'all' || searchKey === 'root') return null;

  const targetNorm = normalizeKey(searchKey);
  const aliases = ALBUM_ALIASES[searchKey] || [targetNorm];

  const subfolders = parentFolder.getFolders();
  let candidate = null;

  while (subfolders.hasNext()) {
    const sf = subfolders.next();
    const sfName = sf.getName();
    const sfNorm = normalizeKey(sfName);

    // 1. Exact normalized match
    if (sfNorm === targetNorm) {
      return sf;
    }

    // 2. Check aliases
    for (let i = 0; i < aliases.length; i++) {
      const alias = aliases[i];
      if (sfNorm === alias || sfNorm.indexOf(alias) !== -1 || alias.indexOf(sfNorm) !== -1) {
        return sf;
      }
    }

    // 3. Fallback partial substring
    if (!candidate && (sfNorm.indexOf(targetNorm) !== -1 || targetNorm.indexOf(sfNorm) !== -1)) {
      candidate = sf;
    }
  }

  return candidate;
}

/**
 * Fetch photos from a specific album or subfolder, or aggregate all subfolders
 */
function getAlbumImages(targetFolderId, albumKey) {
  const parentFolder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  const isAll = !albumKey || albumKey === 'all' || albumKey === 'root';

  // CASE 1: "all" — Return images from all subfolders + parent folder
  if (isAll && (!targetFolderId || targetFolderId === DRIVE_FOLDER_ID)) {
    let allImages = [];

    // Collect from all subfolders
    const subfolders = parentFolder.getFolders();
    while (subfolders.hasNext()) {
      const sf = subfolders.next();
      allImages = allImages.concat(getImagesFromFolder(sf, sf.getName(), 80));
    }

    // Also include any loose images directly in the root folder
    const rootImages = getImagesFromFolder(parentFolder, 'Highlights', 50);
    allImages = allImages.concat(rootImages);

    // Sort newest first
    allImages.sort(function(a, b) {
      return new Date(b.dateCreated) - new Date(a.dateCreated);
    });

    return createJsonResponse({
      status: 'success',
      album: 'all',
      folderId: DRIVE_FOLDER_ID,
      folderName: 'All Celebrations',
      total: allImages.length,
      images: allImages
    });
  }

  // CASE 2: Specific folder requested by folderId or subfolder name
  let targetFolder = null;

  // Try direct folder ID if provided and distinct from parent
  if (targetFolderId && targetFolderId !== DRIVE_FOLDER_ID) {
    try {
      targetFolder = DriveApp.getFolderById(targetFolderId);
    } catch (_) {}
  }

  // Check known direct folder ID mapping
  if (!targetFolder && albumKey && ALBUM_FOLDER_IDS[albumKey]) {
    try {
      targetFolder = DriveApp.getFolderById(ALBUM_FOLDER_IDS[albumKey]);
    } catch (_) {}
  }

  // If not found yet, dynamically discover subfolder inside parent
  if (!targetFolder && albumKey) {
    targetFolder = findSubfolder(parentFolder, albumKey);
  }

  // If still not found, return empty or fallback
  if (!targetFolder) {
    return createJsonResponse({
      status: 'success',
      album: albumKey,
      folderId: targetFolderId || '',
      folderName: albumKey,
      total: 0,
      images: [],
      note: 'Subfolder not found in parent Drive folder.'
    });
  }

  const images = getImagesFromFolder(targetFolder, targetFolder.getName(), 200);

  // Sort newest first
  images.sort(function(a, b) {
    return new Date(b.dateCreated) - new Date(a.dateCreated);
  });

  return createJsonResponse({
    status: 'success',
    folderId: targetFolder.getId(),
    album: albumKey || targetFolder.getName(),
    folderName: targetFolder.getName(),
    total: images.length,
    images: images
  });
}

/**
 * Return summary and file count across all discovered subfolders in Drive
 */
function getAllAlbumsSummary() {
  const parentFolder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  const subfolders = parentFolder.getFolders();
  const summary = {};
  const subfolderList = [];

  let grandTotal = 0;
  let rootCover = '';

  // 1. Scan root loose images
  const rootImages = getImagesFromFolder(parentFolder, 'Highlights', 20);
  grandTotal += rootImages.length;
  if (rootImages.length > 0) {
    rootCover = rootImages[0].thumbnailUrl;
  }

  // 2. Scan every subfolder inside the main folder
  while (subfolders.hasNext()) {
    const sf = subfolders.next();
    const sfName = sf.getName();
    const sfId = sf.getId();
    const sfImages = getImagesFromFolder(sf, sfName, 30);

    grandTotal += sfImages.length;
    const coverUrl = sfImages.length > 0 ? sfImages[0].thumbnailUrl : '';
    const imageList = sfImages.map(function(item) { return item.thumbnailUrl; });

    // Standardized slug
    let matchedKey = '';
    const sfNorm = normalizeKey(sfName);

    // Check against standard keys
    for (const key in ALBUM_ALIASES) {
      const aliases = ALBUM_ALIASES[key];
      for (let i = 0; i < aliases.length; i++) {
        if (sfNorm === aliases[i] || sfNorm.indexOf(aliases[i]) !== -1) {
          matchedKey = key;
          break;
        }
      }
      if (matchedKey) break;
    }

    const primaryKey = matchedKey || sfName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

    const albumInfo = {
      folderId: sfId,
      folderName: sfName,
      totalImages: sfImages.length,
      coverUrl: coverUrl,
      images: imageList,
      key: primaryKey
    };

    summary[primaryKey] = albumInfo;
    subfolderList.push(albumInfo);

    // If rootCover is still empty, use the first subfolder cover
    if (!rootCover && coverUrl) {
      rootCover = coverUrl;
    }
  }

  summary['all'] = {
    folderId: DRIVE_FOLDER_ID,
    folderName: 'All Celebrations',
    totalImages: grandTotal,
    coverUrl: rootCover,
    key: 'all'
  };

  return createJsonResponse({
    status: 'success',
    mainFolderId: DRIVE_FOLDER_ID,
    totalCelebrations: grandTotal,
    albums: summary,
    subfolders: subfolderList
  });
}

/**
 * Helper to return JSON with CORS headers
 */
function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
