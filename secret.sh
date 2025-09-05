#!/usr/bin/env bash

# get Replit database URL 
export DBURL=$([ -f "/tmp/replitdb" ] && cat /tmp/replitdb || echo $REPLIT_DB_URL)

# set key value
curl $DBURL -d 'ACCESS_TOKEN=teste 2'
curl -XPOST $DBURL/ACCESS_TOKEN=teste

export TOKEN="$(curl -s $DBURL/ACCESS_TOKEN)"

# get key value
curl $DBURL/ACCESS_TOKEN?encode=true
curl -s $DBURL/ACCESS_TOKEN

# delete key
curl -XDELETE $DBURL/ACCESS_TOKEN


# list DB keys
curl $DBURL --get -d 'prefix='
curl "$DBURL?encode=true&prefix="

# save user deno.kv
deno task kv admin senha email nome