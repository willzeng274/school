// likely changes to lab5.c
// print the URL first (final loop, before the hex):
printf("%s ", argv[i + 1]);
// status code + bytes (final loop, before cleanup):
long code = 0;
curl_easy_getinfo(handles[i], CURLINFO_RESPONSE_CODE, &code);
printf("%s %ld %zu\n", argv[i + 1], code, pages[i].size);
// SHA-1 (openssl/sha.h), 20 bytes = 40 hex:
unsigned char s1[SHA_DIGEST_LENGTH];
SHA1((unsigned char *)buf, size, s1);
// MD5, 16 bytes = 32 hex (evp.h):
unsigned char md[EVP_MAX_MD_SIZE];
unsigned int len;
EVP_Digest(buf, size, md, &len, EVP_md5(), NULL);
// hash as one string:
char hex[65];
for (int j = 0; j < 32; j++)
    sprintf(hex + 2 * j, "%02x", h[j]);
// page as a C string (strstr, strlen):
buf = realloc(buf, size + 1);
buf[size] = '\0';
// count a word:
int c = 0;
for (char *q = buf; (q = strstr(q, "word")); q++)
    c++;
// save the page to a file:
FILE *f = fopen("out.html", "wb");
fwrite(buf, 1, size, f);
fclose(f);
// failed transfers (after the loop):
CURLMsg *msg;
int left;
while ((msg = curl_multi_info_read(cm, &left))) {
    if (msg->msg == CURLMSG_DONE &&
        msg->data.result != CURLE_OK)
        printf("%s\n",
               curl_easy_strerror(msg->data.result));
}
// options: CURLOPT_TIMEOUT 10L
// CURLOPT_USERAGENT "ece252"   CURLOPT_NOBODY 1L (HEAD)
