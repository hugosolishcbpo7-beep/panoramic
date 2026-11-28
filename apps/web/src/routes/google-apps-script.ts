const source = `// Panoramic Stone & Paint — Google Apps Script endpoint for the existing PocketBase client sync.
// Configure DRIVE_FOLDER_ID and SHARED_SECRET under Apps Script > Project Settings > Script properties.
// Deploy this project as a Web app (execute as you; access setting must allow the server to call it).
// The Drive folder should remain private. Do not expose SHARED_SECRET in browser code.

function doGet() {
  return reply({ ok: true, service: 'Panoramic Drive sync', version: 1 });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return reply({ ok: false, error: 'A JSON request body is required.' });
    }

    var payload = JSON.parse(e.postData.contents);
    var properties = PropertiesService.getScriptProperties();
    var expectedSecret = properties.getProperty('SHARED_SECRET');
    if (!expectedSecret || !payload || payload.secret !== expectedSecret) {
      return reply({ ok: false, error: 'Unauthorized' });
    }

    if (!Array.isArray(payload.clients) || payload.clients.length > 100) {
      return reply({ ok: false, error: 'clients must be an array containing at most 100 records.' });
    }

    var folderId = properties.getProperty('DRIVE_FOLDER_ID');
    if (!folderId) return reply({ ok: false, error: 'Drive folder is not configured.' });

    // Validate the entire batch before writing any files.
    payload.clients.forEach(function(client) {
      if (!client || typeof client !== 'object' ||
          typeof client.id !== 'string' || !/^[a-z0-9]{15}$/.test(client.id)) {
        throw new Error('Invalid client record ID.');
      }
    });

    lock.waitLock(30000);
    var folder = DriveApp.getFolderById(folderId);
    var count = 0;

    payload.clients.forEach(function(client) {
      var filename = 'panoramic-client-' + client.id + '.json';
      var fileText = JSON.stringify(client, null, 2);
      var matches = folder.getFilesByName(filename);
      if (matches.hasNext()) {
        matches.next().setContent(fileText);
      } else {
        folder.createFile(filename, fileText, MimeType.PLAIN_TEXT);
      }
      count++;
    });

    return reply({ ok: true, count: count });
  } catch (error) {
    // Avoid returning exception details that may contain private data.
    return reply({ ok: false, error: 'Sync failed. Check the script properties, Drive folder access, and execution logs.' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function reply(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
`;

export function loader() {
  return new Response(source, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': 'attachment; filename="panoramic-google-apps-script.txt"'
    }
  });
}
