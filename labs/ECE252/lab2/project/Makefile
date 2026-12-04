CC = gcc
CFLAGS = -Wall -g -std=c99
LDLIBS = -lcurl -lz -lpthread

paster: paster.c lab_png.c crc.c zutil.c
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

check: paster
	./paster -t 6 -n 1 && md5sum -c img1.md5

.PHONY: clean check
clean:
	rm -rf paster all.png *.dSYM
