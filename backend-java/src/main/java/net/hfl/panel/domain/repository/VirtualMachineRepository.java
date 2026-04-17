package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.VirtualMachine;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface VirtualMachineRepository extends JpaRepository<VirtualMachine, UUID> {
    Page<VirtualMachine> findByOrganizationId(UUID orgId, Pageable pageable);
    Page<VirtualMachine> findByNodeId(UUID nodeId, Pageable pageable);
    List<VirtualMachine> findByNodeIdAndStatus(UUID nodeId, VirtualMachine.VmStatus status);
    long countByNodeId(UUID nodeId);
    long countByOrganizationId(UUID orgId);

    @Query("SELECT COUNT(vm) FROM VirtualMachine vm WHERE vm.node.id = :nodeId AND vm.status NOT IN ('DELETED','DELETING')")
    long countActiveByNodeId(UUID nodeId);
}
