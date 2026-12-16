import { assertAdmin } from '~~/server/utils/adminAuth';
import { uploadImageToImgur, validateIconFile } from '~~/server/utils/imgur';

export default defineEventHandler(async (event) => {
  assertAdmin(event);

  const { imgurClientId } = useRuntimeConfig(event);
  if (!imgurClientId) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Imgur client ID is not configured. Set NUXT_IMGUR_CLIENT_ID.'
    });
  }

  const parts = await readMultipartFormData(event);
  const file = parts?.find((part) => part.name === 'file');
  if (!file || !file.data) {
    throw createError({ statusCode: 400, statusMessage: 'No image file provided' });
  }

  const validationError = validateIconFile(file.type, file.data.byteLength);
  if (validationError) {
    throw createError({ statusCode: 400, statusMessage: validationError });
  }

  const url = await uploadImageToImgur(file.data, imgurClientId);
  return { url };
});
