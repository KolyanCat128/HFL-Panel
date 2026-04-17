package store

import (
	"fmt"

	bolt "go.etcd.io/bbolt"
)

var licenseBucket = []byte("licenses")

type Store struct {
	db *bolt.DB
}

func Open(path string) (*Store, error) {
	db, err := bolt.Open(path, 0600, nil)
	if err != nil {
		return nil, fmt.Errorf("open bolt db: %w", err)
	}

	err = db.Update(func(tx *bolt.Tx) error {
		_, err := tx.CreateBucketIfNotExists(licenseBucket)
		return err
	})
	if err != nil {
		db.Close()
		return nil, fmt.Errorf("create bucket: %w", err)
	}

	return &Store{db: db}, nil
}

func (s *Store) Close() error {
	return s.db.Close()
}

func (s *Store) SaveLicense(id string, data []byte) error {
	return s.db.Update(func(tx *bolt.Tx) error {
		return tx.Bucket(licenseBucket).Put([]byte(id), data)
	})
}

func (s *Store) GetLicense(id string) ([]byte, error) {
	var data []byte
	err := s.db.View(func(tx *bolt.Tx) error {
		v := tx.Bucket(licenseBucket).Get([]byte(id))
		if v == nil {
			return fmt.Errorf("license not found: %s", id)
		}
		data = make([]byte, len(v))
		copy(data, v)
		return nil
	})
	return data, err
}

func (s *Store) ListLicenses() ([][]byte, error) {
	var result [][]byte
	err := s.db.View(func(tx *bolt.Tx) error {
		b := tx.Bucket(licenseBucket)
		return b.ForEach(func(k, v []byte) error {
			cp := make([]byte, len(v))
			copy(cp, v)
			result = append(result, cp)
			return nil
		})
	})
	return result, err
}

func (s *Store) DeleteLicense(id string) error {
	return s.db.Update(func(tx *bolt.Tx) error {
		return tx.Bucket(licenseBucket).Delete([]byte(id))
	})
}
