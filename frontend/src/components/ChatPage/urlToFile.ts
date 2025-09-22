export async function urlToFile(url: string, filename: string): Promise<File> {
  const response = await fetch(url);
  const blob = await response.blob();

  // blob.type이 비어있거나 잘못됐을 때 강제로 지정
  const type = blob.type && blob.type.startsWith("image/")
    ? blob.type
    : "image/png";

  return new File([blob], filename, { type });
}
