package storage

import (
	"errors"
	"sync"
	"time"
)

const (
	epoch         = int64(1704067200)
	machineIDBits = uint(8)
	sequenceBits  = uint(12)
	maxMachineID  = int64(-1 ^ (-1 << machineIDBits))
	maxSequence   = int64(-1 ^ (-1 << sequenceBits))
	machineIDShift = sequenceBits
	timestampShift = sequenceBits + machineIDBits
)

type IDGenerator struct {
	mu         sync.Mutex
	machineID  int64
	sequence   int64
	lastTime   int64
}

func NewIDGenerator(machineID int64) (*IDGenerator, error) {
	if machineID < 0 || machineID > maxMachineID {
		return nil, errors.New("machine ID out of range")
	}
	return &IDGenerator{
		machineID: machineID,
		sequence:  0,
		lastTime:  -1,
	}, nil
}

func (g *IDGenerator) Generate() int64 {
	g.mu.Lock()
	defer g.mu.Unlock()

	now := time.Now().Unix()

	if now < g.lastTime {
		now = g.lastTime
	}

	if now == g.lastTime {
		g.sequence = (g.sequence + 1) & maxSequence
		if g.sequence == 0 {
			for now <= g.lastTime {
				now = time.Now().Unix()
			}
		}
	} else {
		g.sequence = 0
	}

	g.lastTime = now

	id := ((now - epoch) << timestampShift) |
		(g.machineID << machineIDShift) |
		g.sequence

	return id
}
