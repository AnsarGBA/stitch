import JSZip from 'jszip';

/**
 * Fetches a photo as a raw Blob to preserve its exact original size and quality.
 * @param {string} url - The image URL
 * @returns {Promise<Blob>}
 */
export const fetchPhotoBlob = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.statusText}`);
  }
  return response.blob();
};

/**
 * Bundles selected photos into a ZIP file.
 * @param {Array} photos - Array of photo objects {id, url, name}
 * @param {string} projectName - Name of the project
 * @param {string} reportContent - The text content for the selection report
 * @param {Function} onProgress - Optional progress callback (current, total)
 * @returns {Promise<Blob>} - The ZIP blob
 */
export const bundlePhotosToZip = async (photos, projectName, reportContent, onProgress) => {
  const zip = new JSZip();
  const folderName = `${projectName.replace(/\s+/g, '_')}_Selected_Photos`;
  const folder = zip.folder(folderName);
  
  // Add Selection Report
  if (reportContent) {
    folder.file('Selection_Report.txt', reportContent);
  }
  
  const total = photos.length;
  for (let i = 0; i < total; i++) {
    const photo = photos[i];
    try {
      if (onProgress) onProgress(i + 1, total);
      
      // Download the full resolution original file
      const downloadUrl = photo.originalUrl || photo.url;
      const fileBlob = await fetchPhotoBlob(downloadUrl);
      
      // Use original name if available, otherwise fallback
      let fileName = photo.name || `Photo_${photo.id || i + 1}`;
      // Add extension if it's completely missing
      if (!fileName.includes('.')) {
        if (fileBlob.type === 'image/png') fileName += '.png';
        else if (fileBlob.type === 'image/webp') fileName += '.webp';
        else fileName += '.jpg';
      }
      
      folder.file(fileName, fileBlob);
    } catch (error) {
      console.error(`Error processing photo ${photo.id}:`, error);
      // Continue with other photos
    }
  }
  
  return zip.generateAsync({ type: 'blob' });
};
