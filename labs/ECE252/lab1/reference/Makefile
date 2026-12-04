CC      = gcc
CFLAGS  = -Wall -Wextra -g -std=c99
LDLIBS  = -lz

LIB_OBJS = lab_png.o crc.o zutil.o
TARGETS  = pnginfo findpng catpng

all: $(TARGETS)

pnginfo: pnginfo.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

findpng: findpng.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

catpng: catpng.o $(LIB_OBJS)
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

%.o: %.c lab_png.h crc.h zutil.h
	$(CC) $(CFLAGS) -c $<

.PHONY: clean
clean:
	rm -f *.o $(TARGETS) all.png
