<?php
namespace Source\Models\Treatment;
use Source\Core\Model;

class Deworming extends Model {
    private ?int $id; private ?int $sheepsId; private ?string $vermifuge; private ?string $aplicationDate; private ?string $nextAplication; private ?string $dose; private ?string $via; private ?string $aplicator; private ?string $observation; private ?int $active;
    public function __construct(?int $id=null, ?int $sheepsId=null, ?string $vermifuge=null, ?string $aplicationDate=null, ?string $nextAplication=null, ?string $dose=null, ?string $via=null, ?string $aplicator=null, ?string $observation=null, ?int $active=1) {
        $this->id=$id; $this->sheepsId=$sheepsId; $this->vermifuge=$vermifuge; $this->aplicationDate=$aplicationDate; $this->nextAplication=$nextAplication; $this->dose=$dose; $this->via=$via; $this->aplicator=$aplicator; $this->observation=$observation; $this->active=$active;
        $this->table='deworming'; $this->primaryKey='id'; $this->fillable=['sheepsId','vermifuge','aplicationDate','nextAplication','dose','via','aplicator','observation','active'];
    }
    public function getId(): ?int{return $this->id;} public function setId($v):void{$this->id=$v===null?null:(int)$v;}
    public function getSheepsId(): ?int{return $this->sheepsId;} public function setSheepsId($v):void{$this->sheepsId=$v===null?null:(int)$v;}
    public function getVermifuge(): ?string{return $this->vermifuge;} public function setVermifuge($v):void{$this->vermifuge=$v;}
    public function getAplicationDate(): ?string{return $this->aplicationDate;} public function setAplicationDate($v):void{$this->aplicationDate=$v;}
    public function getNextAplication(): ?string{return $this->nextAplication;} public function setNextAplication($v):void{$this->nextAplication=$v;}
    public function getDose(): ?string{return $this->dose;} public function setDose($v):void{$this->dose=$v;}
    public function getVia(): ?string{return $this->via;} public function setVia($v):void{$this->via=$v;}
    public function getAplicator(): ?string{return $this->aplicator;} public function setAplicator($v):void{$this->aplicator=$v;}
    public function getObservation(): ?string{return $this->observation;} public function setObservation($v):void{$this->observation=$v;}
    public function getActive(): ?int{return $this->active;} public function setActive($v):void{$this->active=$v===null?null:(int)$v;}
}
