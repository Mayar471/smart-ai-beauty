import assert from 'node:assert/strict';

const pixel =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=';

export async function saveProfilePhotos(post) {
  const response = await post('/api/photos', { face: pixel, body: pixel });
  assert.equal(response.status, 200);
  return (await response.json()).user.photoRevision;
}

export async function saveProfileFeatures(post, photoRevision) {
  const features = {
    version: 1,
    face: { shape: 'oval', lengthToWidth: 1.3, jawToCheek: 0.7 },
    body: { balance: 'balanced', vertical: 'long-legs', shoulderToHip: 1.02, legToTorso: 1.5 },
  };
  const response = await post('/api/features', { photoRevision, features });
  assert.equal(response.status, 200);
}
