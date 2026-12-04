CC = gcc
CFLAGS = -Wall -g -std=c99 -Iinclude $(shell xml2-config --cflags)
LDLIBS = -lcurl $(shell xml2-config --libs) -lpthread

SRCS = $(wildcard src/*.c)
OBJS = $(SRCS:.c=.o)
DEPS = $(SRCS:.c=.d)

all: findpng2

findpng2: $(OBJS)
	$(CC) $(CFLAGS) -o $@ $^ $(LDLIBS)

# compile each .c to .o and write a .d file listing the headers it uses
src/%.o: src/%.c
	$(CC) $(CFLAGS) -MMD -MP -c $< -o $@

-include $(DEPS)

.PHONY: all clean
clean:
	rm -f src/*.o src/*.d findpng2 png_urls.txt
