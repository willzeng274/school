/**
 * @file findpng.c
 * @brief Recursively list every real PNG file under a directory.
 *
 * Usage: ./findpng <directory>
 * Output: one relative path per line, or "findpng: No PNG file found".
 * Symbolic links are not followed (lstat + S_ISLNK falls through).
 */

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <dirent.h>      /* opendir, readdir, closedir */
#include <sys/stat.h>    /* lstat, S_ISDIR, S_ISREG   */
#include <unistd.h>
#include <limits.h>      /* PATH_MAX */
#include "lab_png.h"

#ifndef PATH_MAX
#define PATH_MAX 4096
#endif

/* Open the file, read 8 bytes, check the signature. 1 = PNG, 0 = not. */
static int file_is_png(const char *path)
{
    FILE *fp = fopen(path, "rb");
    if (fp == NULL) {
        return 0;          /* unreadable file: treat as not a PNG */
    }
    U8 sig[PNG_SIG_SIZE];
    size_t n = fread(sig, 1, PNG_SIG_SIZE, fp);
    fclose(fp);
    return is_png(sig, n);
}

/**
 * Walk `dir` recursively. Prints each PNG path and bumps *count.
 * Returns 0 on success, -1 if the directory could not be opened.
 */
static int find_png(const char *dir, int *count)
{
    DIR *p_dir = opendir(dir);
    if (p_dir == NULL) {
        perror(dir);
        return -1;
    }

    struct dirent *ent;
    while ((ent = readdir(p_dir)) != NULL) {
        /* skip self and parent, otherwise we recurse forever */
        if (strcmp(ent->d_name, ".") == 0 || strcmp(ent->d_name, "..") == 0) {
            continue;
        }

        /* build "dir/name" */
        char path[PATH_MAX];
        int len = snprintf(path, sizeof(path), "%s/%s", dir, ent->d_name);
        if (len < 0 || (size_t)len >= sizeof(path)) {
            fprintf(stderr, "path too long: %s/%s\n", dir, ent->d_name);
            continue;
        }

        /* lstat (not stat) so a symlink shows up as a link, not its target */
        struct stat st;
        if (lstat(path, &st) < 0) {
            perror(path);
            continue;
        }

        if (S_ISDIR(st.st_mode)) {
            find_png(path, count);                /* recurse */
        } else if (S_ISREG(st.st_mode)) {
            if (st.st_size >= PNG_SIG_SIZE && file_is_png(path)) {
                printf("%s\n", path);
                (*count)++;
            }
        }
        /* symlinks, fifos, sockets, etc. fall through and are ignored */
    }

    closedir(p_dir);
    return 0;
}

int main(int argc, char *argv[])
{
    if (argc != 2) {
        fprintf(stderr, "Usage: %s <directory>\n", argv[0]);
        return 1;
    }

    int count = 0;
    if (find_png(argv[1], &count) != 0) {
        return 1;
    }

    if (count == 0) {
        printf("findpng: No PNG file found\n");
    }
    return 0;
}
