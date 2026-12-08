/**
 * ============================================================================
 * GOOGLE APPS SCRIPT FOR AMAL & IRENE WEDDING INVITATION (PHOTOS ONLY)
 * ============================================================================
 *
 * Google Drive Album Sync (With Automatic Subfolder Discovery):
 *   - Automatically discovers subfolders inside the Main Folder
 *     (e.g., "Save the Date", "Betrothal", "Engagement", "Wedding").
 *   - doGet(e?action=album&album=engagement): Returns photos from that specific subfolder.
 *   - doGet(e?action=album&album=all): Returns all photos from root + all subfolders.
 *   - doGet(e?action=albums): Returns summary of all subfolders with photo counts & cover previews.
 *
 * ----------------------------------------------------------------------------
 * HOW TO DEPLOY:
 * 1. Go to https://script.google.com -> Click "New project".
 * 2. Replace ALL code in the editor with this file.
 * 3. Click "Deploy" -> "New deployment" -> Type: "Web app".
 * 4. Execute as: "Me" | Who has access: "Anyone" -> Click "Deploy".
 * 5. Copy the Web app URL and paste it into `window.GOOGLE_SHEETS_SCRIPT_URL` in index.html.
 * ============================================================================
 */

// Configuration
const DRIVE_FOLDER_ID = '1VM2N14QxUgVnGkKR9VTq2haNxPM1fHy0'; // Amal & Irene - Images Google Drive Folder

// Album Key Aliases for smart subfolder matching (matching subfolders inside Amal & Irene - Images)
const ALBUM_ALIASES = {
  'save_the_date':  ['savethedate', 'announcement', 'countdown'],
  'betrothal':      ['betrothal', 'manasamatham', 'sacredpromise', 'promise', 'gathering'],
  'engagement':     ['engagement', 'ringexchange', 'ring', 'ceremony'],
  'wedding':        ['wedding', 'holymatrimony', 'matrimony', 'marriage', 'church', 'reception']
};

// Optional direct subfolder IDs (leave empty to auto-discover subfolders inside DRIVE_FOLDER_ID by name)
const ALBUM_FOLDER_IDS = {};

/**
 * Handle GET Requests (Fetch Album Images or Albums Summary)
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'albums';

    if (action === 'album') {
      const albumKey = (e && e.parameter && e.parameter.album) || '';
      const folderId = (e && e.parameter && e.parameter.folderId) || '';
      const subfolder = (e && e.parameter && e.parameter.subfolder) || '';
      return getAlbumImages(folderId, albumKey || subfolder);
    } else {
      return getAllAlbumsSummary();
    }
  } catch (err) {
    return createJsonResponse({ status: 'error', message: err.toString() });
  }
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
