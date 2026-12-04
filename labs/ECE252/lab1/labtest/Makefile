CC     = gcc
CFLAGS = -Wall -g -std=c99
LDLIBS = -lz

TARGETS = ihdr_info idat_info iend_info chunk_list fix_crc set_height

all: $(TARGETS)

# every tool is one .c file + crc.c
%: %.c crc.c crc.h
	$(CC) $(CFLAGS) -o $@ $< crc.c $(LDLIBS)

.PHONY: clean
clean:
	rm -rf $(TARGETS) *.o *.dSYM test.png
